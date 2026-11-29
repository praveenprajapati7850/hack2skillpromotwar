import type { z } from 'zod';
import type {
  AirQualitySnapshotSchema,
  AqiClassificationBasisSchema,
  CpcbAqiResultSchema,
  CpcbCategorySchema,
  DataSourceKindSchema,
  HourlyAirQualityPointSchema,
  LocationPointSchema,
  ObservationBasisSchema,
  PollutantConcentrationSchema,
  PollutantKeySchema,
  PollutantSubIndexSchema,
  StationDetailsSchema,
  WeatherContextSchema,
} from '../schemas/air.schema';
import type {
  HouseholdPledgeSchema,
  HouseholdProfileSchema,
  PledgeCategorySchema,
  SensitivityGroupSchema,
  SupportedLanguageSchema,
} from '../schemas/profile.schema';
import type {
  ConfidenceLevelSchema,
  PersonalizedPlanSchema,
  RoutineGenerationResponseSchema,
  RoutineScheduleSlotSchema,
  WhyThisWhyNowSchema,
} from '../schemas/routine.schema';

export type * from './commute';

/** Supported Indian CPCB NAQI and application domain types inferred from Zod contracts. */
export type PollutantKey = z.infer<typeof PollutantKeySchema>;
export type DataSourceKind = z.infer<typeof DataSourceKindSchema>;
export type AqiClassificationBasis = z.infer<typeof AqiClassificationBasisSchema>;
export type ObservationBasis = z.infer<typeof ObservationBasisSchema>;
export type CpcbCategory = z.infer<typeof CpcbCategorySchema>;
export type LocationPoint = z.infer<typeof LocationPointSchema>;
export type PollutantConcentration = z.infer<typeof PollutantConcentrationSchema>;
export type PollutantSubIndex = z.infer<typeof PollutantSubIndexSchema>;
export type CpcbAqiResult = z.infer<typeof CpcbAqiResultSchema>;
export type HourlyAirQualityPoint = z.infer<typeof HourlyAirQualityPointSchema>;
export type WeatherContext = z.infer<typeof WeatherContextSchema>;
export type StationDetails = z.infer<typeof StationDetailsSchema>;
export type AirQualitySnapshot = z.infer<typeof AirQualitySnapshotSchema>;
export type SensitivityGroup = z.infer<typeof SensitivityGroupSchema>;
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;
export type PreferredOutdoorWindow = HouseholdProfile['preferredOutdoorWindow'];
export type HouseholdProfile = z.infer<typeof HouseholdProfileSchema>;
export type PledgeCategory = z.infer<typeof PledgeCategorySchema>;
export type HouseholdPledge = z.infer<typeof HouseholdPledgeSchema>;
export type NavTabId =
  'dashboard' | 'planner' | 'indoor' | 'commute' | 'simulator' | 'community';
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;
export type WhyThisWhyNowItem = z.infer<typeof WhyThisWhyNowSchema>;
export type RoutineScheduleSlot = z.infer<typeof RoutineScheduleSlotSchema>;
export type PersonalizedPlanResult = z.infer<typeof PersonalizedPlanSchema>;
export type RoutineGenerationResponse = z.infer<typeof RoutineGenerationResponseSchema>;
export type RoutineGroundedFacts = RoutineGenerationResponse['groundedFacts'];

/** Relative forecast exposure suitability tier (never a medical safety guarantee). */
export type ActivitySuitability =
  | 'Lower Forecast Exposure'
  | 'Moderate — Caution for Sensitive Groups'
  | 'Elevated — Limit Outdoor Exertion';

/** Contiguous forecast time window ranked by composite CPCB AQI. */
export interface ActivityWindow {
  startIso: string;
  endIso: string;
  startLabel: string;
  endLabel: string;
  durationHours: number;
  avgPm25: number | null;
  avgAqi: number;
  dominantPollutants: PollutantKey[];
  category: CpcbCategory;
  suitability: ActivitySuitability;
  exposureReductionVsWorstPct: number | null;
}

/** Multi-window 24-hour forecast exposure ranking and conflict analysis. */
export interface ActivityWindowAnalysis {
  hasLowerExposureOutdoorWindow: boolean;
  appliedAqiThreshold: number;
  sensitivityAdjusted: boolean;
  bestWindow: ActivityWindow | null;
  worstWindow: ActivityWindow | null;
  allWindows: ActivityWindow[];
  peakHourLabel: string | null;
  cleanestHourLabel: string | null;
  detectedResolutionMinutes: number | null;
  dataQualityWarnings: string[];
  pollutantConflictNote: string | null;
  medicalSafetyDisclaimer: string;
  summaryReason: string;
}

/** Dispersion / stagnation risk classification from surface meteorology. */
export type StagnationRiskLevel =
  | 'Low Dispersion Risk'
  | 'Moderate Stagnation'
  | 'High Stagnation / Inversion Risk'
  | 'Insufficient Data';

/** Deterministic atmospheric stagnation and boundary-layer trapping assessment. */
export interface AtmosphericStagnationAssessment {
  riskLevel: StagnationRiskLevel;
  score: number | null;
  hasReliableMeteorology: boolean;
  windSpeedKmh: number | null;
  humidityPct: number | null;
  temperatureC: number | null;
  diurnalTempSwingC: number | null;
  lowWindHoursNext24h: number | null;
  drivers: string[];
  summary: string;
  methodologyNote: string;
}
