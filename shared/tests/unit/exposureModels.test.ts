import { describe, expect, it } from 'vitest';
import {
  calculateCadrRecommendation,
  calculateDeterministicCadrSizing,
  calculateIndoorConcentrationScenario,
  calculateModeCommuteMetrics,
  calculateTripCo2Kg,
  compareAllCommuteModes,
  simulateWhatIfModeShift,
} from '../../src';

describe('Commute Emissions & Particulate Exposure Models', () => {
  it('returns trip CO2 and rejects invalid distances', () => {
    expect(calculateTripCo2Kg('walking', 5)).toBe(0);
    expect(calculateTripCo2Kg('solo-petrol-car', 10)).toBeGreaterThan(1);
    expect(() => calculateTripCo2Kg('metro-rail', 0)).toThrow(RangeError);
    expect(() => calculateTripCo2Kg('metro-rail', 600)).toThrow(RangeError);
    expect(() => calculateTripCo2Kg('metro-rail', Number.NaN)).toThrow(RangeError);
  });

  it('returns Lower, Moderate, Elevated, and Unavailable exposure levels by ambient PM2.5', () => {
    expect(calculateModeCommuteMetrics('metro-rail', 10, 15).exposureLevel).toBe('Lower');
    expect(calculateModeCommuteMetrics('auto-rickshaw', 10, 80).exposureLevel).toBe(
      'Moderate',
    );
    expect(calculateModeCommuteMetrics('cycling', 10, 150).exposureLevel).toBe(
      'Elevated',
    );

    const missing = calculateModeCommuteMetrics('metro-rail', 10, null, {
      avgSpeedKmh: 30,
      exposureMultiplier: 0.7,
      ventilationM3PerHour: 0.8,
    });
    expect(missing.inhaledPm25Ug).toBeNull();
    expect(missing.exposureLevel).toBe('Unavailable');

    expect(() => calculateModeCommuteMetrics('metro-rail', 10, -1)).toThrow(RangeError);
    expect(() => calculateModeCommuteMetrics('metro-rail', 10, 3000)).toThrow(RangeError);
  });

  it('returns all 8 commute modes sorted by emissions and computes What-If shift deltas', () => {
    const allWithPm = compareAllCommuteModes(10, 90);
    expect(allWithPm).toHaveLength(8);
    expect(allWithPm[0]?.co2Kg).toBe(0);
    expect(compareAllCommuteModes(10, null)).toHaveLength(8);

    const shift = simulateWhatIfModeShift({
      distanceKmOneWay: 10,
      tripsPerWeek: 10,
      baselineMode: 'solo-petrol-car',
      targetMode: 'metro-rail',
      ambientPm25: 100,
    });
    expect(shift.weeklyCo2SavedKg).toBeGreaterThan(0);
    expect(shift.annualCo2SavedKg).toBeGreaterThan(shift.monthlyCo2SavedKg);
    expect(shift.inhaledExposureChangePct).not.toBeNull();

    const zeroPm = simulateWhatIfModeShift({
      distanceKmOneWay: 10,
      tripsPerWeek: 10,
      baselineMode: 'solo-petrol-car',
      targetMode: 'metro-rail',
      ambientPm25: 0,
    });
    expect(zeroPm.inhaledExposureChangePct).toBe(0);

    const nullPm = simulateWhatIfModeShift({
      distanceKmOneWay: 10,
      tripsPerWeek: 10,
      baselineMode: 'solo-petrol-car',
      targetMode: 'metro-rail',
      ambientPm25: null,
    });
    expect(nullPm.weeklyInhaledPm25DeltaUg).toBeNull();
    expect(nullPm.exposureUnavailableReason).toContain('Ambient PM2.5 is unavailable');

    expect(() =>
      simulateWhatIfModeShift({
        distanceKmOneWay: 10,
        tripsPerWeek: 0,
        baselineMode: 'solo-petrol-car',
        targetMode: 'metro-rail',
        ambientPm25: 50,
      }),
    ).toThrow(RangeError);
  });
});

describe('Indoor Air CADR Sizing & Steady-State Scenario', () => {
  const baseRoom = {
    roomName: 'Living Room',
    lengthFt: 14,
    widthFt: 12,
    heightFt: 10,
    existingPurifierCadrM3h: 0,
    ventilation: 'closed-ac' as const,
    cookingFuel: 'lpg' as const,
    outdoorPm25: 160,
  };

  it('returns CADR adequacy classes and modelled indoor concentration scenarios', () => {
    const noneRec = calculateCadrRecommendation(baseRoom);
    expect(noneRec.sizing.purifierAdequacy).toBe('None Installed');
    expect(noneRec.concentrationScenario?.isModelledScenario).toBe(true);
    expect(
      noneRec.concentrationScenario?.estimatedWithRecommendedPurifierPm25,
    ).toBeLessThan(noneRec.concentrationScenario?.estimatedIndoorPm25 ?? 0);

    const undersized = calculateDeterministicCadrSizing({
      ...baseRoom,
      existingPurifierCadrM3h: 80,
    });
    expect(undersized.purifierAdequacy).toBe('Undersized');

    const adequate = calculateDeterministicCadrSizing({
      ...baseRoom,
      existingPurifierCadrM3h: 400,
    });
    expect(adequate.purifierAdequacy).toBe('Adequate');
  });

  it('returns null scenario when outdoor PM2.5 is missing and throws on invalid dimensions', () => {
    const noOutdoor = calculateCadrRecommendation({ ...baseRoom, outdoorPm25: null });
    expect(noOutdoor.concentrationScenario).toBeNull();
    expect(noOutdoor.scenarioUnavailableReason).toContain('Outdoor PM2.5 is unavailable');

    const sizing = calculateDeterministicCadrSizing(baseRoom);
    expect(
      calculateIndoorConcentrationScenario({ ...baseRoom, outdoorPm25: -5 }, sizing),
    ).toBeNull();

    expect(() => calculateDeterministicCadrSizing({ ...baseRoom, lengthFt: 1 })).toThrow(
      RangeError,
    );
    expect(() => calculateDeterministicCadrSizing({ ...baseRoom, widthFt: 200 })).toThrow(
      RangeError,
    );
    expect(() => calculateDeterministicCadrSizing({ ...baseRoom, heightFt: 2 })).toThrow(
      RangeError,
    );
    expect(() =>
      calculateDeterministicCadrSizing({ ...baseRoom, existingPurifierCadrM3h: -10 }),
    ).toThrow(RangeError);
  });
});
