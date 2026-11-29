import { describe, expect, it, vi } from 'vitest';
import {
  createGeminiRoutineGenerator,
  type GeminiModelsClient,
} from '../../src/providers/gemini.provider';

const SAMPLE_REQ = {
  prompt: 'Plan today safely.',
  systemInstruction: 'Return strict JSON.',
  abortSignal: new AbortController().signal,
};

describe('createGeminiRoutineGenerator', () => {
  it('returns undefined when apiKey is null and no client is injected', async () => {
    const generator = createGeminiRoutineGenerator({ apiKey: null });

    expect(generator.isConfigured).toBe(false);
    expect(await generator.generateStructuredJson(SAMPLE_REQ)).toBeUndefined();
  });

  it('reports configured when an apiKey is provided', () => {
    const generator = createGeminiRoutineGenerator({
      apiKey: 'fake-test-key',
      modelName: 'gemini-custom-test',
    });

    expect(generator.isConfigured).toBe(true);
    expect(generator.modelName).toBe('gemini-custom-test');
  });

  it('returns model text when injected GeminiModelsClient responds', async () => {
    const generateContent = vi.fn().mockResolvedValueOnce({ text: '{"headline":"Ok"}' });
    const client: GeminiModelsClient = { models: { generateContent } };
    const generator = createGeminiRoutineGenerator({ apiKey: null, client });

    const raw = await generator.generateStructuredJson(SAMPLE_REQ);

    expect(generator.isConfigured).toBe(true);
    expect(raw).toBe('{"headline":"Ok"}');
    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-4-hydrogen',
        contents: SAMPLE_REQ.prompt,
      }),
    );
  });

  it('returns undefined when injected GeminiModelsClient omits text', async () => {
    const generateContent = vi.fn().mockResolvedValueOnce({});
    const generator = createGeminiRoutineGenerator({
      apiKey: null,
      client: { models: { generateContent } },
    });

    const raw = await generator.generateStructuredJson(SAMPLE_REQ);

    expect(raw).toBeUndefined();
  });
});
