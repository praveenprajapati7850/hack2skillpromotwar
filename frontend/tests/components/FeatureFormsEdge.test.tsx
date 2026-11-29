import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyButton } from '../../src/components/CopyButton';
import { LocationSelectorModal } from '../../src/components/layout/LocationSelectorModal';
import { SidebarNav } from '../../src/components/layout/SidebarNav';
import { TopBar } from '../../src/components/layout/TopBar';
import { useCurrentPm25 } from '../../src/context/selectors';
import { CommunityHubView } from '../../src/features/community/components/CommunityHubView';
import { CommuteView } from '../../src/features/commute/components/CommuteView';
import { IndoorAirView } from '../../src/features/indoor-air/components/IndoorAirView';
import { DailyPlannerView } from '../../src/features/routine/components/DailyPlannerView';
import { RoutinePlanOutput } from '../../src/features/routine/components/RoutinePlanOutput';
import { WhatIfSimulatorView } from '../../src/features/what-if/components/WhatIfSimulatorView';
import { useAccessibleDialog } from '../../src/hooks/useAccessibleDialog';
import { useCommuteComparison } from '../../src/hooks/useExposureComparison';
import { buildAirQualitySnapshot, buildRoutineResponse } from '../../src/test/builders';
import { renderWithProviders } from '../../src/test/test-utils';

describe('Feature Forms, Controls & Null-Snapshot Edge Cases', () => {
  afterEach(() => vi.restoreAllMocks());

  it('handles IndoorAirView CADR states, CommuteView missing PM2.5, and WhatIf reverse shifts', async () => {
    const user = userEvent.setup();
    const noPmSnap = buildAirQualitySnapshot({ currentPollutants: [] });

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

    renderWithProviders(<CommuteView />, {
      providerProps: { initialSnapshot: noPmSnap, skipInitialFetch: true },
    });
    const dist = screen.getByLabelText(/One-Way Trip Distance/i);
    await user.clear(dist);
    await user.type(dist, '20');
    expect(screen.getAllByText(/Unavailable/i).length).toBeGreaterThan(0);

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

  it('handles DailyPlannerView errors, CommunityHubView null snapshot, and dialog Escape/cancel', async () => {
    const user = userEvent.setup();
    const geminiResp = buildRoutineResponse({
      generationMode: 'gemini-structured',
      modelUsed: 'gemini-2.5-flash',
      fallbackReason: undefined,
    });
    const baseCard = geminiResp.plan.whyThisWhyNowCards[0];
    const baseSlot = geminiResp.plan.scheduleSlots[0];
    if (baseCard)
      geminiResp.plan.whyThisWhyNowCards.push({
        ...baseCard,
        id: 'c2',
        priority: 'Medium',
      });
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
    expect(await screen.findByText(/Shift outdoor movement/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Generate Personalized Plan/i }));
    expect(await screen.findByText(/Planner timeout/i)).toBeInTheDocument();

    renderWithProviders(<CommunityHubView />, {
      providerProps: { initialSnapshot: null, skipInitialFetch: true },
    });
    await user.type(screen.getByLabelText(/Locality \/ Landmark/i), 'Dwarka Sector 12');
    expect(screen.getByText(/Load a location snapshot/i)).toBeInTheDocument();

    const onClose = vi.fn();
    function EmptyDialogProbe() {
      const { dialogRef } = useAccessibleDialog({ isOpen: true, onClose });
      const pm25 = useCurrentPm25();
      const { safeDistanceKm } = useCommuteComparison(Number.NaN, null);
      return (
        <dialog ref={dialogRef} tabIndex={-1}>
          <span>{pm25 === null ? 'no-pm25' : pm25}</span>
          <span>{safeDistanceKm}</span>
        </dialog>
      );
    }
    const { container } = renderWithProviders(<EmptyDialogProbe />, {
      providerProps: { initialSnapshot: null, skipInitialFetch: true },
    });
    const dlg = container.querySelector('dialog');
    if (dlg) {
      fireEvent.keyDown(dlg, { key: 'Tab' });
      fireEvent.keyDown(dlg, { key: 'Escape' });
    }
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByText('no-pm25')).toBeInTheDocument();
  });

  it('handles CopyButton, SidebarNav brand link, TopBar, RoutinePlanOutput fallback, and search errors', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    const onSelectTab = vi.fn();

    render(
      <div>
        <CopyButton text="abc" label="Copy P" copiedLabel="Copied P" variant="primary" />
        <SidebarNav activeTab="commute" onSelectTab={onSelectTab} />
        <TopBar
          activeLabel="Air Quality"
          location={{
            id: 'custom',
            name: 'CustomTown',
            region: '',
            country: 'India',
            lat: 20,
            lon: 78,
          }}
          loading={true}
          onOpenMobileMenu={vi.fn()}
          onOpenLocationModal={vi.fn()}
          onRefresh={vi.fn()}
        />
        <RoutinePlanOutput
          result={buildRoutineResponse({
            generationMode: 'deterministic-fallback',
            modelUsed: null,
            fallbackReason: 'Fallback active',
          })}
        />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: /Copy P/i }));
    await user.click(screen.getByRole('button', { name: /Copied P/i }));
    await user.click(screen.getByRole('link', { name: /VayuSaathi AI/i }));
    expect(onSelectTab).toHaveBeenCalledWith('dashboard');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Search offline'));
    render(
      <LocationSelectorModal
        isOpen={true}
        currentLocation={{
          id: 'delhi',
          name: 'New Delhi',
          region: 'Delhi NCR',
          country: 'India',
          lat: 28.6139,
          lon: 77.209,
        }}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(await screen.findByText(/Search offline/i)).toBeInTheDocument();
  });
});
