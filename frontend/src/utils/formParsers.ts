import {
  DOCUMENTED_EMISSION_FACTORS,
  TRANSPORT_MODE_ORDER,
  type CookingFuelType,
  type HouseholdPledge,
  type HouseholdProfile,
  type SupportedLanguage,
  type TransportModeId,
  type VentilationHabit,
} from '@vayu/shared';

const COOKING_FUELS = ['lpg', 'induction', 'biomass-kerosene'] as const;
const VENTILATION_HABITS = ['closed-ac', 'exhaust-only', 'cross-ventilation'] as const;
const LANGUAGES = ['en', 'hi', 'mr', 'ta', 'bn'] as const;
const OUTDOOR_WINDOWS = ['early-morning', 'midday', 'evening'] as const;
const PLEDGE_CATEGORIES = [
  'Commute',
  'Indoor Air',
  'Household Energy',
  'Community',
] as const;

const parseFrom = <T extends string>(
  allowed: readonly T[],
  raw: string,
  fallback: T,
): T => allowed.find((item) => item === raw) ?? fallback;

/** Ordered list of all supported transport modes paired with display labels. */
export function getTransportModeOptions(): ReadonlyArray<{
  id: TransportModeId;
  label: string;
}> {
  return TRANSPORT_MODE_ORDER.map((id) => ({
    id,
    label: DOCUMENTED_EMISSION_FACTORS[id].label,
  }));
}

/** Parses a DOM select value into a validated TransportModeId. */
export const parseTransportModeId = (raw: string, fallback: TransportModeId) =>
  parseFrom(TRANSPORT_MODE_ORDER, raw, fallback);
/** Parses a DOM select value into a validated CookingFuelType. */
export const parseCookingFuel = (raw: string, fallback: CookingFuelType) =>
  parseFrom(COOKING_FUELS, raw, fallback);
/** Parses a DOM select value into a validated VentilationHabit. */
export const parseVentilationHabit = (raw: string, fallback: VentilationHabit) =>
  parseFrom(VENTILATION_HABITS, raw, fallback);
/** Parses a DOM select value into a validated SupportedLanguage. */
export const parseSupportedLanguage = (raw: string, fallback: SupportedLanguage) =>
  parseFrom(LANGUAGES, raw, fallback);
/** Parses a DOM select value into a validated preferred outdoor window. */
export const parseOutdoorWindow = (
  raw: string,
  fallback: HouseholdProfile['preferredOutdoorWindow'],
) => parseFrom(OUTDOOR_WINDOWS, raw, fallback);
/** Parses a DOM select value into a validated pledge category. */
export const parsePledgeCategory = (raw: string, fallback: HouseholdPledge['category']) =>
  parseFrom(PLEDGE_CATEGORIES, raw, fallback);
