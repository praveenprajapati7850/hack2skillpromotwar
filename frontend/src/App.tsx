import { useEffect, useRef } from 'react';
import type { NavTabId } from '@vayu/shared';
import { LocationSelectorModal } from './components/layout/LocationSelectorModal';
import { MobileNavDrawer } from './components/layout/MobileNavDrawer';
import { SidebarNav } from './components/layout/SidebarNav';
import { TopBar } from './components/layout/TopBar';
import { AppProvider, useAppActions, useAppState } from './context/AppContext';
import { CommuteView } from './features/commute/components/CommuteView';
import { CommunityHubView } from './features/community/components/CommunityHubView';
import { DashboardView } from './features/dashboard/components/DashboardView';
import { IndoorAirView } from './features/indoor-air/components/IndoorAirView';
import { DailyPlannerView } from './features/routine/components/DailyPlannerView';
import { WhatIfSimulatorView } from './features/what-if/components/WhatIfSimulatorView';

const TAB_TITLES: Readonly<Record<NavTabId, readonly [string, string]>> = {
  dashboard: ['Air Quality', 'CPCB AQI & 24h forecast'],
  planner: ['Daily Planner', 'Why This, Why Now? AI plan'],
  indoor: ['Indoor Air', 'CADR sizing & low-cost fixes'],
  commute: ['Commute', 'CO₂ vs inhaled PM2.5'],
  simulator: ['What-If Simulator', 'Quantified shift trade-offs'],
  community: ['Community Hub', 'Pledges & reporting templates'],
};

const TAB_VIEWS: Readonly<Record<NavTabId, React.ComponentType>> = {
  dashboard: DashboardView,
  planner: DailyPlannerView,
  indoor: IndoorAirView,
  commute: CommuteView,
  simulator: WhatIfSimulatorView,
  community: CommunityHubView,
};

const SKIP_CLS =
  'sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md';
const MAIN_CLS = 'mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6 lg:px-8';
const H1_CLS = 'text-2xl font-bold tracking-tight text-slate-900 outline-none';

function MainPane(p: {
  activeTab: NavTabId;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const [title, subtitle] = TAB_TITLES[p.activeTab];
  const ActiveView = TAB_VIEWS[p.activeTab];
  return (
    <main id="main-content" tabIndex={-1} className={MAIN_CLS}>
      <div className="mb-6">
        <h1 ref={p.headingRef} tabIndex={-1} className={H1_CLS}>
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </div>
      <section id={`tabpanel-${p.activeTab}`} aria-label={title}>
        <ActiveView />
      </section>
    </main>
  );
}

function useTabFocusOnSwitch(activeTab: NavTabId) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const firstRenderRef = useRef(true);
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    headingRef.current?.focus();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [activeTab]);
  return headingRef;
}

function ShellContent() {
  const s = useAppState();
  const a = useAppActions();
  const headingRef = useTabFocusOnSwitch(s.activeTab);
  const topProps = {
    activeLabel: TAB_TITLES[s.activeTab][0],
    location: s.location,
    loading: s.loading,
    onOpenLocationModal: () => a.setLocationModalOpen(true),
    onRefresh: () => void a.refreshSnapshot(true),
    onOpenMobileMenu: () => a.setMobileMenuOpen(true),
  };
  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
      <a href="#main-content" className={SKIP_CLS}>
        Skip to main content
      </a>
      <output className="sr-only" aria-live="polite" aria-atomic="true">
        {s.statusAnnouncement}
      </output>
      <SidebarNav activeTab={s.activeTab} onSelectTab={a.setActiveTab} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar {...topProps} />
        <MainPane activeTab={s.activeTab} headingRef={headingRef} />
      </div>
    </div>
  );
}

function ShellDialogs() {
  const s = useAppState();
  const a = useAppActions();
  return (
    <>
      <MobileNavDrawer
        isOpen={s.mobileMenuOpen}
        activeTab={s.activeTab}
        onSelectTab={a.setActiveTab}
        onClose={() => a.setMobileMenuOpen(false)}
      />
      <LocationSelectorModal
        isOpen={s.locationModalOpen}
        currentLocation={s.location}
        onSelect={a.selectLocation}
        onClose={() => a.setLocationModalOpen(false)}
      />
    </>
  );
}

/** Root VayuSaathi AI application component wrapping the shell in `AppProvider`. */
export default function App() {
  return (
    <AppProvider>
      <ShellContent />
      <ShellDialogs />
    </AppProvider>
  );
}
