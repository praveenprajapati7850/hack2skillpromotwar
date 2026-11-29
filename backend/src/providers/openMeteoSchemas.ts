import { z } from 'zod';

const numOpt = z.number().nullable().optional();
const numArrOpt = z.array(z.number().nullable()).optional();

/** Zod schema validating Open-Meteo CAMS air-quality responses. */
export const OpenMeteoAirResponseSchema = z.object({
  timezone: z.string().optional(),
  current: z
    .object({
      time: z.string(),
      pm2_5: numOpt,
      pm10: numOpt,
      nitrogen_dioxide: numOpt,
      sulphur_dioxide: numOpt,
      carbon_monoxide: numOpt,
      ozone: numOpt,
    })
    .optional(),
  hourly: z.object({
    time: z.array(z.string()),
    pm2_5: numArrOpt,
    pm10: numArrOpt,
    nitrogen_dioxide: numArrOpt,
    sulphur_dioxide: numArrOpt,
    carbon_monoxide: numArrOpt,
    ozone: numArrOpt,
  }),
});

/** Zod schema validating Open-Meteo surface meteorology responses. */
export const OpenMeteoWeatherResponseSchema = z.object({
  current: z
    .object({
      temperature_2m: numOpt,
      relative_humidity_2m: numOpt,
      apparent_temperature: numOpt,
      wind_speed_10m: numOpt,
    })
    .optional(),
  hourly: z
    .object({
      time: z.array(z.string()),
      temperature_2m: numArrOpt,
      relative_humidity_2m: numArrOpt,
      wind_speed_10m: numArrOpt,
    })
    .optional(),
});

/** Zod schema validating Open-Meteo geocoding search responses. */
export const OpenMeteoGeocodeSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        admin1: z.string().optional(),
        country: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.string().optional(),
      }),
    )
    .optional(),
});
