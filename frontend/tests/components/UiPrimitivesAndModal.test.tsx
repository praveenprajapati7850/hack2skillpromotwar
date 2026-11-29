import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyButton } from '../../src/components/CopyButton';
import { LocationSelectorModal } from '../../src/components/layout/LocationSelectorModal';
import { SidebarNav } from '../../src/components/layout/SidebarNav';
import { TopBar } from '../../src/components/layout/TopBar';
import { useCurrentPm25 } from '../../src/context/selectors';
import { RoutinePlanOutput } from '../../src/features/routine/components/RoutinePlanOutput';
import { useAccessibleDialog } from '../../src/hooks/useAccessibleDialog';
import { useCommuteComparison } from '../../src/hooks/useExposureComparison';
import { buildRoutineResponse } from '../../src/test/builders';
import { renderWithProviders } from '../../src/test/test-utils';

describe('UI Primitives & Dialog Accessibility', () => {
  afterEach(() => vi.restoreAllMocks());

  it('invokes onClose when Escape is pressed inside an empty accessible dialog', () => {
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

  it('navigates home from SidebarNav and copies text with CopyButton', async () => {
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
    expect(screen.getByText(/Fallback active/i)).toBeInTheDocument();
  });

  it('displays search fallback alert in LocationSelectorModal when location fetch fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Search offline'));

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
