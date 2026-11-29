import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommunityHubView } from '../../src/features/community/components/CommunityHubView';
import { CommuteView } from '../../src/features/commute/components/CommuteView';
import { IndoorAirView } from '../../src/features/indoor-air/components/IndoorAirView';
import { DailyPlannerView } from '../../src/features/routine/components/DailyPlannerView';
import { WhatIfSimulatorView } from '../../src/features/what-if/components/WhatIfSimulatorView';
import { buildAirQualitySnapshot, buildRoutineResponse } from '../../src/test/builders';
import { renderWithProviders } from '../../src/test/test-utils';

describe('Feature Views Edge Cases', () => {
  afterEach(() => vi.restoreAllMocks());

  it('updates IndoorAirView CADR adequacy status when dimensions and purifier CADR change', async () => {
    const user = userEvent.setup();
    renderWithProviders(<IndoorAirView />);

    const lengthInput = screen.getByLabelText(/Length \(ft\)/i);
    await user.clear(lengthInput);
    await user.type(lengthInput, '18');
    const widthInput = screen.getByLabelText(/Width \(ft\)/i);
    await user.clear(widthInput);
    await user.type(widthInput, '14');
    const ceilingInput = screen.getByLabelText(/Ceiling \(ft\)/i);
    await user.clear(ceilingInput);
    await user.type(ceilingInput, '10');

    const cadr = screen.getByLabelText(/Existing Purifier CADR/i);
    await user.clear(cadr);
    await user.type(cadr, '80');
    expect(screen.getByText(/Undersized/i)).toBeInTheDocument();

    await user.clear(cadr);
    await user.type(cadr, '600');
    expect(screen.getByText(/Adequate/i)).toBeInTheDocument();
  });

  it('displays Unavailable PM2.5 exposure note in CommuteView when ambient PM2.5 is missing', async () => {
    const user = userEvent.setup();
    const noPmSnap = buildAirQualitySnapshot({ currentPollutants: [] });
    renderWithProviders(<CommuteView />, {
      providerProps: { initialSnapshot: noPmSnap, skipInitialFetch: true },
    });

    const dist = screen.getByLabelText(/One-Way Trip Distance/i);
    await user.clear(dist);
    await user.type(dist, '20');

    expect(screen.getAllByText(/Unavailable/i).length).toBeGreaterThan(0);
  });

  it('handles reverse higher-emission shifts in WhatIfSimulatorView when PM2.5 is missing', async () => {
    const user = userEvent.setup();
    const noPmSnap = buildAirQualitySnapshot({ currentPollutants: [] });
    renderWithProviders(<WhatIfSimulatorView />, {
      providerProps: { initialSnapshot: noPmSnap, skipInitialFetch: true },
    });

    await user.click(screen.getByRole('button', { name: /Solo Car → Metro/i }));
    await user.selectOptions(
      screen.getByLabelText(/Current \(Baseline\) Mode/i),
      'metro-rail',
    );
    await user.selectOptions(
      screen.getByLabelText(/Alternative \(Target\) Mode/i),
      'solo-petrol-car',
    );

    expect(screen.getByText(/What-If Lifestyle Shift Scenario/i)).toBeInTheDocument();
  });

  it('renders Gemini routine cards when DailyPlannerView succeeds and error alert when API fails', async () => {
    const user = userEvent.setup();
    const geminiResp = buildRoutineResponse({
      generationMode: 'gemini-structured',
      modelUsed: 'gemini-2.5-flash',
      fallbackReason: undefined,
    });
    const baseCard = geminiResp.plan.whyThisWhyNowCards[0];
    const baseSlot = geminiResp.plan.scheduleSlots[0];
    if (baseCard) {
      geminiResp.plan.whyThisWhyNowCards.push({
        ...baseCard,
        id: 'c2',
        priority: 'Medium',
      });
    }
    if (baseSlot) {
      geminiResp.plan.scheduleSlots.push(
        { ...baseSlot, timeWindow: '17:00 – 19:00', indoorOutdoor: 'Transit' },
        { ...baseSlot, timeWindow: '20:00 – 22:00', indoorOutdoor: 'Indoor' },
      );
    }
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify(geminiResp), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Planner timeout' }), { status: 504 }),
      );

    renderWithProviders(<DailyPlannerView />);
    await user.selectOptions(screen.getByLabelText(/Primary Commute Mode/i), 'city-bus');
    await user.type(
      screen.getByLabelText(/Optional Routine Context/i),
      'Morning walk at 7 AM',
    );
    await user.click(screen.getByRole('button', { name: /Generate Personalized Plan/i }));
    await waitFor(() =>
      expect(screen.getByText(/Shift outdoor movement/i)).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: /Generate Personalized Plan/i }));
    expect(await screen.findByText(/Planner timeout/i)).toBeInTheDocument();
  });

  it('renders missing-snapshot civic guidance in CommunityHubView when snapshot is null', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CommunityHubView />, {
      providerProps: { initialSnapshot: null, skipInitialFetch: true },
    });

    await user.type(screen.getByLabelText(/Locality \/ Landmark/i), 'Dwarka Sector 12');

    expect(screen.getByText(/Load a location snapshot/i)).toBeInTheDocument();
  });
});
