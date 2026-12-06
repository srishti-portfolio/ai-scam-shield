import { describe, expect, it } from 'vitest';
import { createFakeGemini, silentLogger } from '../../test/fakes.js';
import { TITLE_SYSTEM_INSTRUCTION } from '../analysis/prompts.js';
import { LIMITS } from '../constants.js';
import { HttpError } from '../utils/httpError.js';
import {
  cleanTitle,
  createAssistantService,
  fallbackTitle,
  toGeminiContents,
} from './assistantService.js';

describe('toGeminiContents', () => {
  it('appends the new message as the last user turn', () => {
    const contents = toGeminiContents(
      [
        { role: 'user', text: 'Hi' },
        { role: 'model', text: 'Hello!' },
      ],
      'What is phishing?',
    );
    expect(contents).toEqual([
      { role: 'user', parts: [{ text: 'Hi' }] },
      { role: 'model', parts: [{ text: 'Hello!' }] },
      { role: 'user', parts: [{ text: 'What is phishing?' }] },
    ]);
  });

  it('drops model turns before the first user turn', () => {
    const contents = toGeminiContents([{ role: 'model', text: 'Welcome!' }], 'Hi');
    expect(contents).toEqual([{ role: 'user', parts: [{ text: 'Hi' }] }]);
  });
});

describe('createAssistantService', () => {
  it('returns a plain-text answer', async () => {
    const gemini = createFakeGemini({ text: '**Tip:** never share OTPs.' });
    const assistant = createAssistantService({ gemini, logger: silentLogger });

    await expect(assistant.reply({ message: 'Tips?', history: [] })).resolves.toBe(
      'Tip: never share OTPs.',
    );
    expect(gemini.generateText.mock.calls[0][0].systemInstruction).toMatch(/Shield/);
  });

  it('turns AI failures into a friendly 503', async () => {
    const gemini = createFakeGemini();
    gemini.generateText.mockRejectedValue(new Error('timeout'));
    const assistant = createAssistantService({ gemini, logger: silentLogger });

    const error = await assistant.reply({ message: 'Hi', history: [] }).catch((caught) => caught);
    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(503);
  });

  it('asks the AI to name a new conversation', async () => {
    const gemini = createFakeGemini({ title: '"Fake bank OTP call."' });
    const assistant = createAssistantService({ gemini, logger: silentLogger });

    await expect(assistant.suggestTitle('Someone called asking for my OTP')).resolves.toBe(
      'Fake bank OTP call',
    );
    const request = gemini.generateText.mock.calls[0][0];
    expect(request.systemInstruction).toBe(TITLE_SYSTEM_INSTRUCTION);
    expect(request.contents[0].parts[0].text).toContain('Someone called asking for my OTP');
  });

  it('names the conversation from the question when the AI fails', async () => {
    const gemini = createFakeGemini();
    gemini.generateText.mockRejectedValue(new Error('timeout'));
    const assistant = createAssistantService({ gemini, logger: silentLogger });

    await expect(assistant.suggestTitle('Is this link safe?')).resolves.toBe('Is this link safe?');
  });

  it('names the conversation from the question when the AI returns nothing usable', async () => {
    const gemini = createFakeGemini({ title: '""' });
    const assistant = createAssistantService({ gemini, logger: silentLogger });
    await expect(assistant.suggestTitle('What is vishing?')).resolves.toBe('What is vishing?');
  });
});

describe('cleanTitle', () => {
  it.each([
    ['**Spotting fake job offers**', 'Spotting fake job offers'],
    ['Title: UPI refund scam', 'UPI refund scam'],
    ['“Safe passwords.”\nMore text', 'Safe passwords'],
    ['- Phishing basics', 'Phishing basics'],
  ])('turns %j into %j', (raw, title) => {
    expect(cleanTitle(raw)).toBe(title);
  });

  it('keeps titles within the column size', () => {
    expect(cleanTitle('word '.repeat(40))).toHaveLength(LIMITS.conversationTitleMaxLength);
  });
});

describe('fallbackTitle', () => {
  it('uses the first six words of the question', () => {
    expect(fallbackTitle('  My grandmother got a call from someone saying she won a car ')).toBe(
      'My grandmother got a call from…',
    );
  });

  it('keeps a short question whole', () => {
    expect(fallbackTitle('Is UPI safe?')).toBe('Is UPI safe?');
  });

  it('keeps a title made of very long words within the column size', () => {
    expect(fallbackTitle('x'.repeat(500))).toHaveLength(LIMITS.conversationTitleMaxLength);
  });
});
