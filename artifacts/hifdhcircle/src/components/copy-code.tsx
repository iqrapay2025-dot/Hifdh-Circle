import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'copied' | 'failed';

/** Copy a code to the clipboard and report the real outcome. Code is always selectable for manual copy. */
export function CopyCode({ code, codeTestId, buttonTestId, dark }: { code: string; codeTestId: string; buttonTestId: string; dark?: boolean }) {
  const [status, setStatus] = useState<Status>('idle');

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('unavailable');
      await navigator.clipboard.writeText(code);
      setStatus('copied');
      window.setTimeout(() => setStatus('idle'), 2200);
    } catch {
      setStatus('failed');
    }
  };

  return (
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <code
          className={cn('flex-1 select-all truncate rounded-xl px-4 py-3 font-mono text-base tracking-[0.14em] md:text-lg', dark ? 'bg-sidebar-accent text-sidebar-foreground' : 'bg-muted text-foreground')}
          data-testid={codeTestId}
          tabIndex={0}
          aria-label={`Code ${code}`}
        >{code}</code>
        <button
          type="button"
          onClick={() => void copy()}
          className="press grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[hsl(var(--lime))] text-[hsl(var(--forest))]"
          aria-label="Copy code"
          data-testid={buttonTestId}
        >
          {status === 'copied' ? <Check className="pop h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
      <p role="status" aria-live="polite" className={cn('mt-2 min-h-[1rem] text-xs', dark ? 'text-sidebar-foreground/70' : 'text-muted-foreground')} data-testid={`${buttonTestId}-status`}>
        {status === 'copied' && 'Copied to clipboard.'}
        {status === 'failed' && 'Clipboard is not available here. Select the code above and copy it manually.'}
      </p>
    </div>
  );
}
