import type { PersonalizedPlanResult } from '@vayu/shared';
import type {
  OpenMeteoAirResponse,
  OpenMeteoWeatherResponse,
} from '../../src/providers/types';

/** Builds a valid 30-hour Open-Meteo air response anchored at `startIso`. */
export function buildSampleAirResponse(
  startIso = '2026-11-28T00:00:00.000Z',
  pm25Base = 75,
): OpenMeteoAirResponse {
  const startMs = Date.parse(startIso);
  const time: string[] = [];
  const pm2_5: number[] = [];
  const pm10: number[] = [];
  const no2: number[] = [];
  const so2: number[] = [];
  const co: number[] = [];
  const o3: number[] = [];

  for (let i = 0; i < 30; i++) {
    time.push(new Date(startMs + i * 3_600_000).toISOString().slice(0, 16));
    const wave = i >= 12 && i <= 15 ? -30 : i >= 20 ? 60 : 0;
    pm2_5.push(Math.max(10, pm25Base + wave));
    pm10.push(Math.max(20, pm25Base * 1.6 + wave));
    no2.push(38);
    so2.push(14);
    co.push(850);
    o3.push(48);
  }

  return {
    timezone: 'Asia/Kolkata',
    current: {
      time: time[6] ?? startIso,
      pm2_5: pm25Base,
      pm10: pm25Base * 1.6,
      nitrogen_dioxide: 38,
      sulphur_dioxide: 14,
      carbon_monoxide: 850,
      ozone: 48,
    },
    hourly: {
      time,
      pm2_5,
      pm10,
      nitrogen_dioxide: no2,
      sulphur_dioxide: so2,
      carbon_monoxide: co,
      ozone: o3,
    },
  };
}

/** Builds a matching 30-hour Open-Meteo weather response. */
export function buildSampleWeatherResponse(
  startIso = '2026-11-28T00:00:00.000Z',
): OpenMeteoWeatherResponse {
  const startMs = Date.parse(startIso);
  const time: string[] = [];
  const temperature_2m: number[] = [];
  const relative_humidity_2m: number[] = [];
  const wind_speed_10m: number[] = [];

  for (let i = 0; i < 30; i++) {
    time.push(new Date(startMs + i * 3_600_000).toISOString().slice(0, 16));
    temperature_2m.push(16 + (i % 12));
    relative_humidity_2m.push(55);
    wind_speed_10m.push(7.5);
  }

  return {
    current: {
      temperature_2m: 22.4,
      relative_humidity_2m: 58,
      apparent_temperature: 23.1,
      wind_speed_10m: 7.5,
    },
    hourly: { time, temperature_2m, relative_humidity_2m, wind_speed_10m },
  };
}

/** Builds a schema-valid personalized routine plan for fake Gemini responses. */
export function buildValidPlan(): PersonalizedPlanResult {
  return {
    headline: 'Shift outdoor errands to 12:00–14:00 lower-exposure window',
    language: 'en',
    cautionNotice: 'Informational forecast guidance only — not medical advice.',
    whyThisWhyNowCards: [
      {
        id: 'outdoor-timing',
        actionTitle: 'Schedule errands during 12:00–14:00',
        whyThis: 'Lower composite CPCB AQI reduces inhaled PM2.5.',
        whyNow: 'Afternoon dispersion lowers modelled PM2.5.',
        whatIsImpact: 'Up to 35% lower exposure versus evening peak.',
        evidenceBasis: 'Open-Meteo CAMS 24-hour forecast',
        householdFit: 'General adult household',
        assumptions: 'Hourly gridded forecast model',
        confidenceLevel: 'Moderate',
        limitations: 'Modelled estimate, not a regulatory ground monitor.',
        priority: 'High',
      },
      {
        id: 'commute-shift',
        actionTitle: 'Prefer Metro Rail over solo car',
        whyThis: 'Lower operational CO₂ and enclosed cabin filtration.',
        whyNow: 'Consistent across daily 10 km commute.',
        whatIsImpact: 'Cuts operational CO₂ by over 75% per trip.',
        evidenceBasis: 'Documented passenger-km emission factors',
        householdFit: 'Daily urban commuter',
        assumptions: 'Standard occupancy and speed assumptions',
        confidenceLevel: 'High',
        limitations: 'Modeled microenvironment factor.',
        priority: 'Medium',
      },
    ],
    scheduleSlots: [
      {
        timeWindow: '07:00 – 09:00',
        activity: 'Indoor morning routine',
        guidance: 'Keep exterior windows closed during morning inversion.',
        exposureNote: 'Indicative AQI elevated',
        indoorOutdoor: 'Indoor',
      },
      {
        timeWindow: '12:00 – 14:00',
        activity: 'Primary outdoor errands',
        guidance: 'Lowest forecast window of the day.',
        exposureNote: '35% lower than evening peak',
        indoorOutdoor: 'Outdoor',
      },
      {
        timeWindow: '18:00 – 20:00',
        activity: 'Commute & indoor filtration',
        guidance: 'Use enclosed transit and kitchen exhaust.',
        exposureNote: 'Peak buildup period',
        indoorOutdoor: 'Transit',
      },
    ],
    indoorPriorityTip: 'Run kitchen exhaust during LPG cooking and for 15 minutes after.',
    commutePriorityTip: 'Compare Metro Rail vs solo petrol car in the What-If Simulator.',
  };
}
