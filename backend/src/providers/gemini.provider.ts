import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { RoutineGenerator, RoutineGeneratorRequest } from './types';

const DEFAULT_GEMINI_MODEL_NAME = 'gemini-4-hydrogen';
const DEFAULT_HTTP_TIMEOUT_MS = 25_000;
const str = { type: Type.STRING };

const enumStr = (values: string[]) => ({ type: Type.STRING, enum: values });
const objOf = <T extends Record<string, object>>(properties: T) => ({
  type: Type.OBJECT,
  properties,
  required: Object.keys(properties),
});

const GEMINI_RESPONSE_SCHEMA = objOf({
  headline: str,
  language: enumStr(['en', 'hi', 'mr', 'ta', 'bn']),
  cautionNotice: str,
  whyThisWhyNowCards: {
    type: Type.ARRAY,
    items: objOf({
      id: str,
      actionTitle: str,
      whyThis: str,
      whyNow: str,
      whatIsImpact: str,
      evidenceBasis: str,
      householdFit: str,
      assumptions: str,
      confidenceLevel: enumStr(['High', 'Moderate', 'Low']),
      limitations: str,
      priority: enumStr(['High', 'Medium', 'Low']),
    }),
  },
  scheduleSlots: {
    type: Type.ARRAY,
    items: objOf({
      timeWindow: str,
      activity: str,
      guidance: str,
      exposureNote: str,
      indoorOutdoor: enumStr(['Indoor', 'Outdoor', 'Transit']),
    }),
  },
  indoorPriorityTip: str,
  commutePriorityTip: str,
});

/** Structural subset of GoogleGenAI models client supporting deterministic test doubles. */
export interface GeminiModelsClient {
  models: {
    generateContent(
      params: Parameters<GoogleGenAI['models']['generateContent']>[0],
    ): Promise<{ text?: string | undefined }>;
  };
}

/** Configuration options for `createGeminiRoutineGenerator`. */
export interface GeminiProviderOptions {
  readonly apiKey: string | null;
  readonly modelName?: string;
  readonly timeoutMs?: number;
  readonly client?: GeminiModelsClient;
}

function buildGenAiClient(
  apiKey: string | null,
  timeout: number,
  injected?: GeminiModelsClient,
): GeminiModelsClient | null {
  if (injected) return injected;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { timeout, headers: { 'User-Agent': 'aistudio-build' } },
  });
}

/** Creates a Gemini routine generator backed by the official Google GenAI SDK. */
export function createGeminiRoutineGenerator(
  opt: GeminiProviderOptions,
): RoutineGenerator {
  const modelName = opt.modelName ?? DEFAULT_GEMINI_MODEL_NAME;
  const client = buildGenAiClient(
    opt.apiKey,
    opt.timeoutMs ?? DEFAULT_HTTP_TIMEOUT_MS,
    opt.client,
  );
  return {
    isConfigured: client !== null,
    modelName,
    async generateStructuredJson(req: RoutineGeneratorRequest) {
      if (!client) return undefined;
      const res = await client.models.generateContent({
        model: modelName,
        contents: req.prompt,
        config: {
          systemInstruction: req.systemInstruction,
          abortSignal: req.abortSignal,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      });
      return res.text;
    },
  };
}
