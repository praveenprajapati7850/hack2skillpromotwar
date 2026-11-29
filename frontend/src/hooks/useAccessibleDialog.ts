import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true',
  );
}

function openDialog(dialog: HTMLDialogElement, initialFocus?: HTMLElement | null): void {
  if (!dialog.open) {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }
  (initialFocus ?? getFocusables(dialog)[0] ?? dialog).focus();
}

function closeDialog(dialog: HTMLDialogElement, prev: HTMLElement | null): void {
  if (dialog.open) {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }
  if (prev?.isConnected) prev.focus();
}

function trapTab(dialog: HTMLDialogElement, event: globalThis.KeyboardEvent): void {
  const focusables = getFocusables(dialog);
  const first = focusables[0];
  const last = focusables.at(-1);
  if (!first || !last) {
    event.preventDefault();
    dialog.focus();
    return;
  }
  const active = document.activeElement;
  const edge = event.shiftKey ? first : last;
  if (active === edge || !dialog.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function attachDialogListeners(dialog: HTMLDialogElement, onClose: () => void) {
  const onCancel = (e: Event) => {
    e.preventDefault();
    onClose();
  };
  const onKeyDown = (e: globalThis.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') trapTab(dialog, e);
  };
  const onClick = (e: globalThis.MouseEvent) => {
    if (e.target === dialog) onClose();
  };
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('keydown', onKeyDown);
  dialog.addEventListener('click', onClick);
  return () => {
    dialog.removeEventListener('cancel', onCancel);
    dialog.removeEventListener('keydown', onKeyDown);
    dialog.removeEventListener('click', onClick);
  };
}

/** Options passed to `useAccessibleDialog`. */
export interface UseAccessibleDialogOptions {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly initialFocusRef?: RefObject<HTMLElement | null>;
}

/** Manages a native HTML `<dialog>` modal with focus restoration, Tab trapping, Escape, and backdrop clicks. */
export function useAccessibleDialog(p: UseAccessibleDialogOptions) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (p.isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      const el = document.activeElement;
      triggerRef.current = el instanceof HTMLElement ? el : null;
      openDialog(dialog, p.initialFocusRef?.current);
    } else if (!p.isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      closeDialog(dialog, triggerRef.current);
      triggerRef.current = null;
    }
  }, [p.isOpen, p.initialFocusRef]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !p.isOpen) return;
    return attachDialogListeners(dialog, p.onClose);
  }, [p.isOpen, p.onClose]);
  return { dialogRef };
}
