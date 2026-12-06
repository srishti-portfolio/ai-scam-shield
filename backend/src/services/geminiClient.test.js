import { describe, expect, it, vi } from 'vitest';
import { createGeminiClient, isTemporaryFailure } from './geminiClient.js';

function createSdk(text) {
  return { models: { generateContent: vi.fn().mockResolvedValue({ text }) } };
}

/** An error shaped like the SDK's ApiError. */
function apiError(status, message) {
  return Object.assign(new Error(message), { status });
}

function namedError(name) {
  return Object.assign(new Error(name), { name });
}

const logger = { warn: vi.fn() };
const contents = [{ role: 'user', parts: [{ text: 'hi' }] }];

function clientWithFirstFailure(error, options = {}) {
  const sdk = createSdk('From the light model');
  sdk.models.generateContent.mockRejectedValueOnce(error);
  const client = createGeminiClient({
    apiKey: 'k',
    model: 'gemini-main',
    fallbackModel: 'gemini-light',
    sdk,
    logger,
    ...options,
  });
  const usedModels = () => sdk.models.generateContent.mock.calls.map(([request]) => request.model);
  return { client, sdk, usedModels };
}

describe('createGeminiClient', () => {
  it('requests JSON mode with the schema and parses the reply', async () => {
    const sdk = createSdk('{"riskScore": 10}');
    const client = createGeminiClient({ apiKey: 'k', model: 'gemini-test', sdk });

    const result = await client.generateJson({
      systemInstruction: 'sys',
      prompt: 'p',
      schema: { type: 'object' },
    });

    expect(result).toEqual({ riskScore: 10 });
    const request = sdk.models.generateContent.mock.calls[0][0];
    expect(request).toMatchObject({
      model: 'gemini-test',
      contents: 'p',
      config: {
        systemInstruction: 'sys',
        responseMimeType: 'application/json',
        responseJsonSchema: { type: 'object' },
      },
    });
    expect(request.config.abortSignal).toBeInstanceOf(AbortSignal);
  });

  it('returns trimmed text for chat replies', async () => {
    const sdk = createSdk('  Hello there  ');
    const client = createGeminiClient({ apiKey: 'k', model: 'm', sdk });
    const contents = [{ role: 'user', parts: [{ text: 'hi' }] }];

    await expect(client.generateText({ systemInstruction: 's', contents })).resolves.toBe(
      'Hello there',
    );
    expect(sdk.models.generateContent.mock.calls[0][0].contents).toBe(contents);
  });

  it('fails clearly on an empty response', async () => {
    const client = createGeminiClient({ apiKey: 'k', model: 'm', sdk: createSdk(undefined) });
    await expect(client.generateText({ systemInstruction: 's', contents: [] })).rejects.toThrow(
      'empty response',
    );
  });

  it('fails when JSON mode returns invalid JSON', async () => {
    const client = createGeminiClient({ apiKey: 'k', model: 'm', sdk: createSdk('not json') });
    await expect(
      client.generateJson({ systemInstruction: 's', prompt: 'p', schema: {} }),
    ).rejects.toThrow(SyntaxError);
  });

  it.each([
    ['overloaded (503)', apiError(503, 'The model is overloaded.')],
    ['rate limited (429)', apiError(429, 'Resource exhausted.')],
    ['too slow', namedError('TimeoutError')],
  ])('retries on the fallback model when the main one is %s', async (_case, error) => {
    const { client, usedModels } = clientWithFirstFailure(error);

    await expect(client.generateText({ systemInstruction: 's', contents })).resolves.toBe(
      'From the light model',
    );
    expect(usedModels()).toEqual(['gemini-main', 'gemini-light']);
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('trying gemini-light'));
  });

  it('uses the fallback for JSON requests too', async () => {
    const { client, sdk } = clientWithFirstFailure(apiError(503, 'unavailable'));
    sdk.models.generateContent.mockResolvedValue({ text: '{"riskScore": 5}' });

    await expect(
      client.generateJson({ systemInstruction: 's', prompt: 'p', schema: {} }),
    ).resolves.toEqual({ riskScore: 5 });
    expect(sdk.models.generateContent.mock.calls[1][0].config.responseMimeType).toBe(
      'application/json',
    );
  });

  it('does not retry a request the fallback would also reject', async () => {
    const { client, usedModels } = clientWithFirstFailure(apiError(400, 'API key not valid.'));
    await expect(client.generateText({ systemInstruction: 's', contents })).rejects.toThrow(
      'API key not valid.',
    );
    expect(usedModels()).toEqual(['gemini-main']);
  });

  it('reports the fallback’s error when both models fail', async () => {
    const { client, sdk } = clientWithFirstFailure(apiError(503, 'overloaded'));
    sdk.models.generateContent.mockRejectedValueOnce(apiError(503, 'still overloaded'));
    await expect(client.generateText({ systemInstruction: 's', contents })).rejects.toThrow(
      'still overloaded',
    );
  });

  it.each([
    ['no fallback model', { fallbackModel: undefined }],
    ['the same model as fallback', { fallbackModel: 'gemini-main' }],
  ])('does not retry with %s', async (_case, options) => {
    const { client, usedModels } = clientWithFirstFailure(apiError(503, 'overloaded'), options);
    await expect(client.generateText({ systemInstruction: 's', contents })).rejects.toThrow();
    expect(usedModels()).toEqual(['gemini-main']);
  });

  it('creates a real SDK client when none is injected', () => {
    expect(() => createGeminiClient({ apiKey: 'k', model: 'm' })).not.toThrow();
  });
});

describe('isTemporaryFailure', () => {
  it.each([
    [apiError(503, 'x'), true],
    [apiError(500, 'x'), true],
    [apiError(504, 'x'), true],
    [namedError('AbortError'), true],
    [new Error('[503 Service Unavailable] The model is overloaded'), true],
    [new Error('RESOURCE_EXHAUSTED: quota'), true],
    [apiError(400, 'Invalid argument'), false],
    [apiError(403, 'Permission denied'), false],
    [new Error('Gemini returned an empty response.'), false],
    ['not an error', false],
  ])('%s -> %s', (error, expected) => {
    expect(isTemporaryFailure(error)).toBe(expected);
  });
});
