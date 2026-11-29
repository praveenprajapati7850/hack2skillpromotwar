import { createMutableClock } from '@vayu/shared';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { AppProvider, type AppProviderProps } from '../context/AppContext';
import { buildAirQualitySnapshot } from './builders';

interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  providerProps?: Omit<AppProviderProps, 'children'>;
}

const DEFAULT_TEST_CLOCK = createMutableClock(Date.parse('2026-11-28T06:05:00.000Z'));

/** Renders a React component wrapped in AppProvider with deterministic test defaults. */
export function renderWithProviders(
  ui: ReactElement,
  { providerProps, ...renderOptions }: RenderWithProvidersOptions = {},
) {
  const mergedProviderProps: Omit<AppProviderProps, 'children'> = {
    initialSnapshot: buildAirQualitySnapshot(),
    skipInitialFetch: true,
    clock: DEFAULT_TEST_CLOCK,
    ...providerProps,
  };

  return render(ui, {
    wrapper: ({ children }) => (
      <AppProvider {...mergedProviderProps}>{children}</AppProvider>
    ),
    ...renderOptions,
  });
}
