import { memo } from 'react';
import type { NavTabId } from '@vayu/shared';
import { NAV_ITEMS, type NavItem } from '../../app/navConfig';

interface SidebarNavProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
}

const BTN_BASE =
  'flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left transition-colors';
const BRAND_CLS =
  'font-display shrink-0 text-lg font-bold tracking-tight whitespace-nowrap text-slate-900';

function SidebarNavItem(p: {
  item: NavItem;
  isActive: boolean;
  onSelectTab: (tab: NavTabId) => void;
}) {
  const Icon = p.item.icon;
  const activeCls = p.isActive
    ? 'bg-teal-50 font-semibold text-teal-900'
    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900';
  const iconCls = p.isActive ? 'text-teal-700' : 'text-slate-500';
  return (
    <button
      type="button"
      onClick={() => p.onSelectTab(p.item.id)}
      aria-current={p.isActive ? 'page' : undefined}
      className={`${BTN_BASE} ${activeCls}`}
    >
      <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${iconCls}`} />
      <div className="min-w-0">
        <p className="truncate text-sm whitespace-nowrap">{p.item.label}</p>
        <p className="truncate text-xs font-normal text-slate-600">{p.item.subtitle}</p>
      </div>
    </button>
  );
}

/** Desktop persistent sidebar navigation listing all six VayuSaathi AI modules. */
export const SidebarNav = memo(function SidebarNav(p: SidebarNavProps) {
  const goHome = (e: React.MouseEvent) => {
    e.preventDefault();
    p.onSelectTab('dashboard');
  };
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
      <div className="flex h-16 items-center border-b border-slate-200 px-6">
        <a href="#main" onClick={goHome} className={BRAND_CLS}>
          VayuSaathi AI
        </a>
      </div>
      <nav aria-label="Primary sections" className="flex-1 space-y-1 p-4">
        {NAV_ITEMS.map((item) => (
          <SidebarNavItem
            key={item.id}
            item={item}
            isActive={item.id === p.activeTab}
            onSelectTab={p.onSelectTab}
          />
        ))}
      </nav>
      <div className="border-t border-slate-200 p-4 text-xs leading-relaxed text-slate-600">
        Indian CPCB NAQI methodology · Open-Meteo CAMS forecasts · Deterministic exposure
        &amp; CADR models.
      </div>
    </aside>
  );
});
