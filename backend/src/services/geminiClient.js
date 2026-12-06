import { GoogleGenAI } from '@google/genai';

/** Per attempt, so main model + fallback stays within the frontend's 60 s wait. */
const DEFAULT_TIMEOUT_MS = 15_000;

/** HTTP statuses that mean "busy or slow right now", not "your request is wrong". */
const TEMPORARY_STATUSES = new Set([429, 500, 502, 503, 504]);
const TEMPORARY_MESSAGE = /overloaded|unavailable|resource.?exhausted|rate.?limit|deadline/i;

/**
 * Whether a Gemini error is worth retrying on the lighter model: the main
 * model is overloaded, rate-limited or too slow. Bad requests and invalid
 * keys are not, since the fallback would fail the same way.
 *
 * @param {unknown} error
 */
export function isTemporaryFailure(error) {
  if (!(error instanceof Error)) return false;
  if (error.name === 'TimeoutError' || error.name === 'AbortError') return true;
  if (TEMPORARY_STATUSES.has(Number(error.status))) return true;
  return TEMPORARY_MESSAGE.test(error.message);
}

/**
 * Thin wrapper around the Gemini SDK: a timeout per request, JSON mode, and
 * an automatic retry on a lighter model when the main one is overloaded or slow.
 *
 * @param {{
 *   apiKey: string,
 *   model: string,
 *   fallbackModel?: string,
 *   timeoutMs?: number,
 *   sdk?: { models: { generateContent: Function } },
 *   logger?: Pick<Console, 'warn'>
 * }} options  `sdk` lets tests inject a fake client.
 */
export function createGeminiClient({
  apiKey,
  model,
  fallbackModel,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  sdk,
  logger = console,
}) {
  const client = sdk ?? new GoogleGenAI({ apiKey });
  const hasFallback = Boolean(fallbackModel) && fallbackModel !== model;

  async function callModel(name, contents, config) {
    const response = await client.models.generateContent({
      model: name,
      contents,
      config: { ...config, abortSignal: AbortSignal.timeout(timeoutMs) },
    });
    const text = response.text?.trim();
    if (!text) throw new Error('Gemini returned an empty response.');
    return text;
  }

  async function generate(contents, config) {
    try {
      return await callModel(model, contents, config);
    } catch (error) {
      if (!hasFallback || !isTemporaryFailure(error)) throw error;
      logger.warn(`Gemini model ${model} unavailable (${error.message}); trying ${fallbackModel}.`);
      return callModel(fallbackModel, contents, config);
    }
  }

  return {
    /**
     * @param {{ systemInstruction: string, prompt: string, schema: object }} request
     * @returns {Promise<unknown>} parsed JSON (validate before use)
     */
    async generateJson({ systemInstruction, prompt, schema }) {
      const text = await generate(prompt, {
        systemInstruction,
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
        temperature: 0.2,
      });
      return JSON.parse(text);
    },

    /**
     * @param {{ systemInstruction: string, contents: Array<{ role: string, parts: Array<{ text: string }> }> }} request
     * @returns {Promise<string>}
     */
    generateText({ systemInstruction, contents }) {
      return generate(contents, { systemInstruction, temperature: 0.5 });
    },
  };
}
