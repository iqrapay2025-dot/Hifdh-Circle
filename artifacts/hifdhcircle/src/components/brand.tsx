import type { ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function LogoMark({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <img src={`${import.meta.env.BASE_URL}${light ? 'logo-light.png' : 'logo.png'}`} width={416} height={355} alt="" aria-hidden="true" className={cn('h-14 w-16 shrink-0 object-contain', className)} />
  );
}

export function BrandLoader({ fullScreen = false, label = 'Loading your learning space' }: { fullScreen?: boolean; label?: string }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        fullScreen ? 'min-h-[100dvh] bg-background' : 'min-h-[15rem] rounded-2xl bg-card/70 px-6 py-8',
      )}
      role="status"
      aria-live="polite"
      aria-label={label}
      data-testid="brand-loader"
    >
      <img
        src={`${import.meta.env.BASE_URL}images/hifdhcircle-loader.webp`}
        width={240}
        height={205}
        alt=""
        aria-hidden="true"
        className="h-32 w-40 object-contain motion-reduce:hidden"
      />
      <img
        src={`${import.meta.env.BASE_URL}images/hifdhcircle-loader.png`}
        width={240}
        height={205}
        alt=""
        aria-hidden="true"
        className="hidden h-32 w-40 object-contain motion-reduce:block"
      />
      <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[hsl(var(--forest-2))]">{label}</span>
    </div>
  );
}

export function Wordmark({ light, iconOnly = false }: { light?: boolean; iconOnly?: boolean }) {
  return (
    <span className="flex items-center gap-2.5" aria-label={iconOnly ? 'HifdhCircle' : undefined}>
      <LogoMark light={light} />
      <span className={cn(iconOnly ? 'sr-only' : 'sr-only font-display text-lg font-semibold tracking-tight min-[480px]:not-sr-only', light ? 'text-[hsl(40_35%_94%)]' : 'text-foreground')}>
        Hifdh<span className="text-[hsl(var(--dawn))]">Circle</span>
      </span>
    </span>
  );
}

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow: string; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="rise mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[hsl(var(--forest-2))]">{eyebrow}</p>
        <h1 className="font-display text-4xl font-medium leading-[1.05] tracking-tight md:text-5xl">{title}</h1>
        {sub && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({ title, body, action, icon }: { title: string; body: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-[hsl(var(--dawn)/0.45)] bg-[hsl(var(--dawn-soft)/0.35)] px-6 py-12 text-center">
      <div className="relative mx-auto max-w-sm">
        {icon && <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-card text-primary shadow-sm">{icon}</div>}
        <h3 className="font-display text-2xl font-medium">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
        {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorState({ onRetry, message }: { onRetry: () => void; message?: string }) {
  return (
    <div className="rounded-2xl border border-[hsl(var(--rose)/0.3)] bg-[hsl(var(--rose)/0.06)] p-8 text-center" data-testid="status-error">
      <AlertTriangle className="mx-auto mb-3 h-6 w-6 text-[hsl(var(--rose))]" />
      <p className="font-display text-xl">We couldn't load this just now.</p>
      <p className="mt-1 text-sm text-muted-foreground">{message ?? 'Check your connection and try again.'}</p>
      <Button variant="outline" className="mt-5 press" onClick={onRetry} data-testid="button-retry">
        <RotateCw className="mr-2 h-4 w-4" /> Try again
      </Button>
    </div>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-[hsl(var(--muted))]', className)} />;
}

export function PageSkeleton() {
  return (
    <BrandLoader label="Loading your learning data" />
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-card-border bg-card p-5 shadow-sm md:p-6', className)}>{children}</section>;
}

export function PanelTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="font-display text-xl font-medium tracking-tight">{children}</h2>
      {aside}
    </div>
  );
}

export function Ring({ value, size = 120, stroke = 9, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--dawn))" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
