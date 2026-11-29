import { z } from 'zod';
import { convertCoUgToMg, roundToOne } from './httpClient';

const CO_PRECISION = 100;
const strOpt = z.string().optional();

/** Zod schema for OpenAQ v3 location lookup responses. */
export const OpenAqLocSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: strOpt,
        distance: z.number().optional(),
        datetimeLast: z.object({ utc: strOpt }).optional(),
      }),
    )
    .optional(),
});

/** Zod schema for OpenAQ v3 latest measurements responses. */
export const OpenAqLatestSchema = z.object({
  results: z
    .array(
      z.object({
        value: z.number().optional(),
        parameter: z.object({ name: strOpt, units: strOpt }).optional(),
        datetime: z.object({ utc: strOpt }).optional(),
      }),
    )
    .optional(),
});

type LatestItems = NonNullable<z.infer<typeof OpenAqLatestSchema>['results']>;

interface ParsedPollutants {
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  coMgM3: number | null;
}

function assignPollutantValue(
  out: ParsedPollutants,
  name: string,
  unit: string,
  val: number,
): void {
  if (name === 'pm25') out.pm25 = roundToOne(val);
  else if (name === 'pm10') out.pm10 = roundToOne(val);
  else if (name === 'no2') out.no2 = roundToOne(val);
  else if (name === 'so2') out.so2 = roundToOne(val);
  else if (name === 'o3') out.o3 = roundToOne(val);
  else if (name === 'co') {
    out.coMgM3 =
      unit.includes('µg') || unit.includes('ug')
        ? convertCoUgToMg(val)
        : Math.round(val * CO_PRECISION) / CO_PRECISION;
  }
}

/** Extracts normalized CPCB pollutant readings and timestamp from OpenAQ latest results. */
export function parseOpenAqLatestValues(items: LatestItems, initialIso: string | null) {
  const out: ParsedPollutants = {
    pm25: null,
    pm10: null,
    no2: null,
    so2: null,
    o3: null,
    coMgM3: null,
  };
  let lastUpdatedIso = initialIso;
  for (const item of items) {
    const name = item.parameter?.name?.toLowerCase();
    const val = item.value;
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || !name) continue;
    assignPollutantValue(out, name, item.parameter?.units?.toLowerCase() ?? '', val);
    if (!lastUpdatedIso && item.datetime?.utc) lastUpdatedIso = item.datetime.utc;
  }
  return { ...out, lastUpdatedIso };
}
