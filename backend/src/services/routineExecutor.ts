import {
  PersonalizedPlanSchema,
  type AirQualitySnapshot,
  type HouseholdProfile,
  type RoutineGenerationResponse,
  type RoutineGroundedFacts,
} from '@vayu/shared';
import type { RoutineGenerator } from '../providers/types';
import { sanitizeGeminiErrorReason } from './routineFacts';
import { buildDeterministicFallbackPlan } from './routineFallbackBuilder';
import { ROUTINE_SYSTEM_INSTRUCTION } from './routinePromptBuilder';

/** Builds a deterministic fallback RoutineGenerationResponse with a clear user-facing reason. */
export function buildFallbackResponse(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
  modelUsed: string | null,
  fallbackReason: string,
  groundedFacts: RoutineGroundedFacts,
): RoutineGenerationResponse {
  return {
    plan: buildDeterministicFallbackPlan(snapshot, profile),
    generationMode: 'deterministic-fallback',
    modelUsed,
    fallbackReason,
    groundedFacts,
  };
}

const SCHEMA_MISMATCH_MSG =
  'AI response did not match the strict output schema; showing the validated deterministic forecast routine instead.';

export interface GeminiAttemptInput {
  readonly generator: RoutineGenerator;
  readonly prompt: string;
  readonly timeoutMs: number;
  readonly snapshot: AirQualitySnapshot;
  readonly profile: HouseholdProfile;
  readonly groundedFacts: RoutineGroundedFacts;
}

/** Calls Gemini with a hard abort timeout and falls back cleanly on any schema or network error. */
export async function runGeminiRoutineAttempt(
  p: GeminiAttemptInput,
): Promise<RoutineGenerationResponse> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), p.timeoutMs);
  const { snapshot, profile, generator, groundedFacts } = p;
  const fail = (r: string) =>
    buildFallbackResponse(snapshot, profile, generator.modelName, r, groundedFacts);
  try {
    const raw = await generator.generateStructuredJson({
      prompt: p.prompt,
      systemInstruction: ROUTINE_SYSTEM_INSTRUCTION,
      abortSignal: ctrl.signal,
    });
    const trimmed = (raw ?? '').trim();
    if (!trimmed) throw new Error('Empty response body from Gemini');
    const parsed = PersonalizedPlanSchema.safeParse(JSON.parse(trimmed));
    if (!parsed.success) return fail(SCHEMA_MISMATCH_MSG);
    return {
      plan: parsed.data,
      generationMode: 'gemini-structured',
      modelUsed: generator.modelName,
      groundedFacts,
    };
  } catch (error) {
    return fail(sanitizeGeminiErrorReason(error));
  } finally {
    clearTimeout(timer);
  }
}
