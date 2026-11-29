import {
  buildPollutantMeasurement,
  computeAveragedConcentration,
  type DataSourceKind,
  type PollutantConcentration,
  type PollutantKey,
} from '@vayu/shared';
import { convertCoUgToMg, roundToOne } from '../providers/httpClient';
import type { OpenAqStationReading, OpenMeteoAirResponse } from '../providers/types';

type SpecTuple = readonly [
  key: PollutantKey,
  stationVal: number | null | undefined,
  hourlySeries: readonly (number | null)[] | undefined,
  fallbackVal: number | null,
  tx?: (v: number | null | undefined) => number | null,
];

function buildStationRecord(
  key: PollutantKey,
  stationVal: number,
  st: OpenAqStationReading,
  measuredAt: string,
): PollutantConcentration {
  return buildPollutantMeasurement(key, stationVal, 'openaq-station', {
    observationBasis: 'instantaneous-snapshot',
    observationCount: 1,
    meetsCoverageRule: false,
    stationName: st.stationName,
    measuredAt: st.lastUpdatedIso ?? measuredAt,
  });
}

function buildRecord(
  [key, stationVal, hourlySeries, fallbackVal, tx = roundToOne]: SpecTuple,
  usableOpenAq: OpenAqStationReading | null,
  currentIdx: number,
  measuredAt: string,
): PollutantConcentration {
  if (usableOpenAq !== null && stationVal !== null && stationVal !== undefined) {
    return buildStationRecord(key, stationVal, usableOpenAq, measuredAt);
  }
  const rolling = computeAveragedConcentration(
    key,
    (hourlySeries ?? []).slice(0, currentIdx + 1).map(tx),
  );
  if (rolling.meetsCoverageRule && rolling.average !== null) {
    return buildPollutantMeasurement(key, rolling.average, 'openmeteo-model', {
      observationBasis: 'rolling-model-average',
      observationCount: rolling.validCount,
      meetsCoverageRule: true,
      measuredAt,
    });
  }
  return buildPollutantMeasurement(key, fallbackVal, 'openmeteo-model', {
    observationBasis: 'hourly-model-point',
    observationCount: fallbackVal !== null ? 1 : 0,
    meetsCoverageRule: false,
    measuredAt,
  });
}

/** Builds the canonical 6-pollutant CPCB measurement array from OpenAQ and Open-Meteo series. */
export function buildAllPollutantRecords(
  airParsed: OpenMeteoAirResponse,
  usableOpenAq: OpenAqStationReading | null,
  currentIdx: number,
  measuredAt: string,
): PollutantConcentration[] {
  const [cur, h, coTx] = [airParsed.current, airParsed.hourly, convertCoUgToMg];
  const specs: readonly SpecTuple[] = [
    ['pm25', usableOpenAq?.pm25, h.pm2_5, roundToOne(cur?.pm2_5)],
    ['pm10', usableOpenAq?.pm10, h.pm10, roundToOne(cur?.pm10)],
    ['no2', usableOpenAq?.no2, h.nitrogen_dioxide, roundToOne(cur?.nitrogen_dioxide)],
    ['so2', usableOpenAq?.so2, h.sulphur_dioxide, roundToOne(cur?.sulphur_dioxide)],
    ['co', usableOpenAq?.coMgM3, h.carbon_monoxide, coTx(cur?.carbon_monoxide), coTx],
    ['o3', usableOpenAq?.o3, h.ozone, roundToOne(cur?.ozone)],
  ];
  return specs.map((s) => buildRecord(s, usableOpenAq, currentIdx, measuredAt));
}

/** Classifies the primary provenance source and display label across a pollutant list. */
export function resolveSnapshotSource(pollutants: readonly PollutantConcentration[]): {
  primarySource: DataSourceKind;
  sourceLabel: string;
} {
  const hasStation = pollutants.some((p) => p.source === 'openaq-station');
  const hasModel = pollutants.some((p) => p.source === 'openmeteo-model');
  if (hasStation && hasModel) {
    return {
      primarySource: 'blended-station-model',
      sourceLabel: 'OpenAQ Snapshot + Open-Meteo CAMS Forecast (Indicative)',
    };
  }
  if (hasStation) {
    return {
      primarySource: 'openaq-station',
      sourceLabel: 'OpenAQ Sensor Snapshot (Indicative)',
    };
  }
  return {
    primarySource: 'openmeteo-model',
    sourceLabel: 'Modelled Air-Quality Estimate (Open-Meteo CAMS)',
  };
}
