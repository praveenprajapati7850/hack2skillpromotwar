import type {
  HourlyAirQualityPoint,
  StagnationRiskLevel,
  WeatherContext,
} from '../types';

const LOW_WIND_KMH = 6;
const FORECAST_SLICE_HOURS = 24;
const MIN_TEMP_SAMPLES = 2;
const HIGH_HUMIDITY_PCT = 75;
const MOD_HUMIDITY_PCT = 60;
const COOL_TEMP_C = 18;
const WIDE_SWING_C = 10;
const CALM_HOURS_THRESHOLD = 10;
const HIGH_RISK_SCORE = 65;
const MOD_RISK_SCORE = 35;

/** Summarizes diurnal temperature swing and calm wind hours over the next 24 forecast points. */
export function summarizeStagnationForecast(
  hourlyForecast: readonly HourlyAirQualityPoint[],
) {
  let [minT, maxT, temps, lowWind, winds] = [Infinity, -Infinity, 0, 0, 0];
  for (const p of hourlyForecast.slice(0, FORECAST_SLICE_HOURS)) {
    if (p.temperatureC !== null && Number.isFinite(p.temperatureC)) {
      minT = Math.min(minT, p.temperatureC);
      maxT = Math.max(maxT, p.temperatureC);
      temps += 1;
    }
    if (p.windSpeedKmh !== null && Number.isFinite(p.windSpeedKmh)) {
      winds += 1;
      if (p.windSpeedKmh < LOW_WIND_KMH) lowWind += 1;
    }
  }
  return {
    diurnalTempSwingC:
      temps >= MIN_TEMP_SAMPLES ? Math.round((maxT - minT) * 10) / 10 : null,
    lowWindHoursNext24h: winds > 0 ? lowWind : null,
  };
}

/** Scores surface wind dispersion contribution and records the primary wind driver. */
export function scoreWindDispersion(wind: number, drivers: string[]): number {
  const tiers: readonly (readonly [number, number, string])[] = [
    [5, 45, `Very calm winds (${wind} km/h) suppress horizontal dispersion.`],
    [9, 28, `Light surface winds (${wind} km/h) limit vertical mixing.`],
    [14, 12, `Moderate winds (${wind} km/h) give partial ventilation.`],
  ];
  for (const [maxWind, pts, msg] of tiers) {
    if (wind < maxWind) {
      drivers.push(msg);
      return pts;
    }
  }
  drivers.push(`Breezy conditions (${wind} km/h) support faster dispersion.`);
  return 0;
}

function buildSecondaryRules(
  hum: number | null,
  temp: number | null,
  swingC: number | null,
  lowWindHours: number | null,
): readonly (readonly [boolean, number, string])[] {
  return [
    [
      hum !== null && hum >= HIGH_HUMIDITY_PCT,
      20,
      `High humidity (${hum}%) promotes hygroscopic haze growth.`,
    ],
    [hum !== null && hum >= MOD_HUMIDITY_PCT && hum < HIGH_HUMIDITY_PCT, 10, ''],
    [
      temp !== null && temp <= COOL_TEMP_C,
      15,
      `Cool surface air (${temp}°C) favors shallow nocturnal inversion.`,
    ],
    [
      swingC !== null && swingC >= WIDE_SWING_C,
      12,
      `Wide diurnal swing (${swingC}°C) favors evening trapping.`,
    ],
    [
      lowWindHours !== null && lowWindHours >= CALM_HOURS_THRESHOLD,
      15,
      `${lowWindHours}/24 forecast hours have wind < ${LOW_WIND_KMH} km/h.`,
    ],
  ];
}

/** Scores humidity, cool surface inversion, diurnal swing, and calm-hour stagnation drivers. */
export function scoreSecondaryDrivers(
  w: WeatherContext,
  swingC: number | null,
  lowWindHours: number | null,
  drivers: string[],
): number {
  const hum =
    w.humidityPct !== null && Number.isFinite(w.humidityPct) ? w.humidityPct : null;
  const temp =
    w.temperatureC !== null && Number.isFinite(w.temperatureC) ? w.temperatureC : null;
  const rules = buildSecondaryRules(hum, temp, swingC, lowWindHours);
  return rules.reduce((sum, [cond, pts, msg]) => {
    if (!cond) return sum;
    if (msg) drivers.push(msg);
    return sum + pts;
  }, 0);
}

/** Maps numeric stagnation score to a qualitative dispersion risk tier and summary. */
export function classifyStagnationRisk(score: number): {
  riskLevel: StagnationRiskLevel;
  summary: string;
} {
  if (score >= HIGH_RISK_SCORE) {
    return {
      riskLevel: 'High Stagnation / Inversion Risk',
      summary:
        'Calm winds and boundary-layer trapping elevate ground-level buildup, especially overnight.',
    };
  }
  if (score >= MOD_RISK_SCORE) {
    return {
      riskLevel: 'Moderate Stagnation',
      summary:
        'Partial dispersion; afternoon mixing may dip concentrations before evening buildup.',
    };
  }
  return {
    riskLevel: 'Low Dispersion Risk',
    summary:
      'Active surface wind supports stronger atmospheric dispersion across the forecast horizon.',
  };
}
