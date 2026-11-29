export {
  analyzeForecastActivityWindows,
  type ActivityWindowOptions,
} from './activityWindows';
export {
  validateAndNormalizeForecastSeries,
  type ParsedForecastPoint,
  type ValidatedForecastSeries,
} from './activityWindowSeries';
export { calculateTripCo2Kg, validateCommuteDistance } from './commuteEmissions';
export {
  categoryFromCpcbAqi,
  computeAveragedConcentration,
  computeCpcbSubIndex,
  computeCpcbSubIndexDetailed,
  healthAdvisoryForCpcbCategory,
  type DetailedSubIndexResult,
  type RollingAverageEvaluation,
} from './cpcb';
export {
  buildPollutantMeasurement,
  computeCpcbAqi,
  type BuildPollutantOptions,
} from './cpcbAqi';
export { extractValidAmbientPm25 } from './cpcbMeasurement';
export { simulateWhatIfModeShift } from './impactComparison';
export { calculateDeterministicCadrSizing, validateRoomDimensions } from './indoorCadr';
export {
  calculateCadrRecommendation,
  calculateIndoorConcentrationScenario,
} from './indoorScenario';
export {
  calculateModeCommuteMetrics,
  compareAllCommuteModes,
  validateAmbientPm25,
} from './particulateExposure';
export {
  buildContiguousActivityWindows,
  buildPollutantConflictNote,
} from './slidingWindows';
export { assessAtmosphericStagnation } from './stagnation';
