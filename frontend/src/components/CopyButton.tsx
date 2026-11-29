import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label: string;
  copiedLabel: string;
  variant?: 'primary' | 'secondary';
}

const RESET_COPIED_DELAY_MS = 2_000;
const BASE_CLS =
  'inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap';
const PRIMARY_CLS = 'bg-teal-700 text-white hover:bg-teal-800';
const SECONDARY_CLS = 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50';

function useClipboardTimer(text: string) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), RESET_COPIED_DELAY_MS);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  }, [text]);
  return { copied, handleCopy };
}

/** Accessible clipboard copy button with polite live confirmation state. */
export const CopyButton = memo(function CopyButton(p: CopyButtonProps) {
  const { copied, handleCopy } = useClipboardTimer(p.text);
  const isPrimary = p.variant === 'primary';
  const variantCls = isPrimary ? PRIMARY_CLS : SECONDARY_CLS;
  const checkCls = isPrimary ? 'text-white' : 'text-emerald-800';
  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-live="polite"
      className={`${BASE_CLS} ${variantCls}`}
    >
      {copied ? (
        <Check aria-hidden="true" className={`h-3.5 w-3.5 ${checkCls}`} />
      ) : (
        <Copy aria-hidden="true" className="h-3.5 w-3.5" />
      )}
      {copied ? p.copiedLabel : p.label}
    </button>
  );
});
