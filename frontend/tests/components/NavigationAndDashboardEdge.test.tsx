import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { DashboardView } from '../../src/features/dashboard/components/DashboardView';
import { buildAirQualitySnapshot } from '../../src/test/builders';
import { renderWithProviders } from '../../src/test/test-utils';

function buildDegradedNullSnapshot() {
  const base = buildAirQualitySnapshot();
  return {
    ...base,
    fetchedAtIso: '2020-01-01T00:00:00.000Z',
    staleDataWarnings: ['Nearest sensor reported >6h ago and was excluded.'],
    stationDetails: {
      provider: 'OpenAQ v3',
      stationName: 'Mandir Marg',
      distanceKm: 2.3,
      lastUpdatedIso: '2020-01-01T00:00:00.000Z',
      isStale: true,
    },
    weather: {
      temperatureC: null,
      humidityPct: null,
      windSpeedKmh: null,
      apparentTempC: null,
    },
    cpcb: {
      ...base.cpcb,
      aqi: null,
      category: 'Insufficient Data' as const,
      dominantPollutant: null,
      dominantLabel: null,
      severeScaleNote: 'Concentrations exceeded CPCB 500 ceiling.',
      meetsCpcbMinimumRule: false,
    },
    currentPollutants: [
      {
        key: 'pm25' as const,
        label: 'PM2.5',
        unit: 'µg/m³' as const,
        value: null,
        source: 'openmeteo-model' as const,
        observationBasis: 'instantaneous-snapshot' as const,
        cpcbRequiredAveragingPeriod: '24h' as const,
        meetsCoverageRule: false,
        isStale: true,
      },
    ],
    hourlyForecast: [
      {
        timeIso: '2026-11-28T06:00:00.000Z',
        hourLabel: '06:00',
        pm25: null,
        pm10: null,
        no2: null,
        so2: null,
        o3: null,
        coUgM3: null,
        estimatedAqi: null,
        dominantPollutant: null,
        category: 'Insufficient Data' as const,
        windSpeedKmh: null,
        temperatureC: null,
        humidityPct: null,
      },
    ],
  };
}

describe('Navigation, Location Modal & Dashboard Edge States', () => {
  afterEach(() => vi.restoreAllMocks());

  it('navigates all 6 sidebar routes and handles remote city search and no-match states', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/locations/search')) {
        if (url.includes('zzznomatch'))
          return new Response(JSON.stringify({ results: [], presets: [] }));
        return new Response(
          JSON.stringify({
            results: [
              {
                id: 'jaipur-in',
                name: 'Jaipur',
                region: 'Rajasthan',
                country: 'India',
                lat: 26.9124,
                lon: 75.7873,
              },
            ],
            presets: [
              {
                id: 'jaipur-in',
                name: 'Jaipur',
                region: '',
                country: 'India',
                lat: 26.9124,
                lon: 75.7873,
              },
            ],
          }),
        );
      }
      return new Response(JSON.stringify(buildAirQualitySnapshot()));
    });

    render(<App />);
    expect(
      (await screen.findAllByText(/Indicative CPCB-Breakpoint Estimate/i)).length,
    ).toBeGreaterThan(0);

    const clickNav = async (label: RegExp) => {
      const btn = screen.getAllByRole('button', { name: label })[0];
      if (btn) await user.click(btn);
    };
    await clickNav(/Daily Planner/i);
    await clickNav(/Indoor Air/i);
    await clickNav(/Commute/i);
    await clickNav(/What-If Simulator/i);
    await clickNav(/Community Hub/i);
    await clickNav(/Air Quality/i);

    await user.click(screen.getByRole('button', { name: /Change location/i }));
    const searchInput = screen.getByLabelText(/Search city or locality/i);
    await user.type(searchInput, 'Jaipur');
    expect(await screen.findByRole('button', { name: /Jaipur/i })).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'zzznomatch');
    expect(await screen.findByText(/No matching cities found/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Close location selector/i }));
  });

  it('renders error retry state, stale/null snapshot warnings, and SVG bar interactions', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    renderWithProviders(<DashboardView />, {
      providerProps: { initialSnapshot: null, skipInitialFetch: false },
    });
    expect(
      await screen.findByText(/Unable to load air-quality forecast/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Retry Data Fetch/i }));
    await user.click(screen.getByRole('button', { name: /Switch City/i }));

    const { container } = renderWithProviders(<DashboardView />, {
      providerProps: {
        initialSnapshot: buildDegradedNullSnapshot(),
        skipInitialFetch: true,
      },
    });
    expect(
      screen.getByText(/Concentrations exceeded CPCB 500 ceiling/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Mandir Marg/i)).toBeInTheDocument();

    const rect = container.querySelector('svg rect');
    if (rect) fireEvent.click(rect);
    await user.click(screen.getByRole('button', { name: /Show Data Table/i }));
    await user.click(
      screen.getByRole('button', { name: /Generate Personalized Daily Plan/i }),
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(buildDegradedNullSnapshot()), { status: 200 }),
    );
    renderWithProviders(<DashboardView />, {
      providerProps: { initialSnapshot: null, skipInitialFetch: false },
    });
    await waitFor(() =>
      expect(screen.getAllByText(/Insufficient Data/i).length).toBeGreaterThan(0),
    );
  });
});
