import type { LocationPoint } from '../types';

const freezeCity = (
  id: string,
  name: string,
  region: string,
  lat: number,
  lon: number,
): Readonly<LocationPoint> =>
  Object.freeze({
    id,
    name,
    region,
    country: 'India',
    lat,
    lon,
    timezone: 'Asia/Kolkata',
  });

/** Default initial location (New Delhi, India) when no saved user preference exists. */
export const DEFAULT_LOCATION: Readonly<LocationPoint> = freezeCity(
  'delhi-in',
  'New Delhi',
  'Delhi NCR',
  28.6139,
  77.209,
);

/** Curated preset Indian metropolitan cities for instant location selection. */
export const PRESET_LOCATIONS: readonly LocationPoint[] = Object.freeze([
  DEFAULT_LOCATION,
  freezeCity('mumbai-in', 'Mumbai', 'Maharashtra', 19.076, 72.8777),
  freezeCity('bengaluru-in', 'Bengaluru', 'Karnataka', 12.9716, 77.5946),
  freezeCity('pune-in', 'Pune', 'Maharashtra', 18.5204, 73.8567),
  freezeCity('kolkata-in', 'Kolkata', 'West Bengal', 22.5726, 88.3639),
  freezeCity('chennai-in', 'Chennai', 'Tamil Nadu', 13.0827, 80.2707),
  freezeCity('hyderabad-in', 'Hyderabad', 'Telangana', 17.385, 78.4867),
  freezeCity('ahmedabad-in', 'Ahmedabad', 'Gujarat', 23.0225, 72.5714),
]);
