import { memo, useRef } from 'react';
import { X } from 'lucide-react';
import type { NavTabId } from '@vayu/shared';
import { NAV_ITEMS, type NavItem } from '../../app/navConfig';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';

interface MobileNavDrawerProps {
  isOpen: boolean;
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onClose: () => void;
}

const DIALOG_CLS =
  'fixed inset-y-0 left-0 z-50 m-0 h-full max-h-none w-72 max-w-[85vw] border-0 bg-white p-0 shadow-xl backdrop:bg-slate-900/45 lg:hidden';
const CLOSE_CLS =
  'flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100';
const LINK_BASE =
  'flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left text-sm';

function MobileNavHeader(p: {
  closeRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  return (
    <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
      <div>
        <h2
          id="mobile-nav-title"
          className="font-display text-lg font-bold tracking-tight text-slate-900"
        >
          VayuSaathi AI
        </h2>
        <p id="mobile-nav-desc" className="sr-only">
          Navigate between the six air quality and lifestyle sections.
        </p>
      </div>
      <button
        ref={p.closeRef}
        type="button"
        onClick={p.onClose}
        aria-label="Close navigation menu"
        className={CLOSE_CLS}
      >
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
}

function MobileNavLinkBtn(p: {
  item: NavItem;
  active: boolean;
  onPick: (id: NavTabId) => void;
}) {
  const Icon = p.item.icon;
  const cls = p.active
    ? 'bg-teal-50 font-semibold text-teal-900'
    : 'text-slate-700 hover:bg-slate-50';
  return (
    <button
      type="button"
      onClick={() => p.onPick(p.item.id)}
      aria-current={p.active ? 'page' : undefined}
      className={`${LINK_BASE} ${cls}`}
    >
      <Icon
        aria-hidden="true"
        className={`h-4 w-4 shrink-0 ${p.active ? 'text-teal-700' : 'text-slate-600'}`}
      />
      <span>{p.item.label}</span>
    </button>
  );
}

function MobileNavList({
  activeTab,
  onPick,
}: {
  activeTab: NavTabId;
  onPick: (id: NavTabId) => void;
}) {
  return (
    <nav aria-label="Mobile sections" className="flex-1 space-y-1 p-4">
      {NAV_ITEMS.map((item) => (
        <MobileNavLinkBtn
          key={item.id}
          item={item}
          active={item.id === activeTab}
          onPick={onPick}
        />
      ))}
    </nav>
  );
}

/** Accessible native `<dialog>` slide-over navigation drawer for viewports below `lg`. */
export const MobileNavDrawer = memo(function MobileNavDrawer(p: MobileNavDrawerProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const { dialogRef } = useAccessibleDialog({
    isOpen: p.isOpen,
    onClose: p.onClose,
    initialFocusRef: closeRef,
  });
  const handlePick = (id: NavTabId) => {
    p.onSelectTab(id);
    p.onClose();
  };
  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby="mobile-nav-title"
      aria-describedby="mobile-nav-desc"
      className={DIALOG_CLS}
    >
      <div className="flex h-full flex-col bg-white">
        <MobileNavHeader closeRef={closeRef} onClose={p.onClose} />
        <MobileNavList activeTab={p.activeTab} onPick={handlePick} />
      </div>
    </dialog>
  );
});
