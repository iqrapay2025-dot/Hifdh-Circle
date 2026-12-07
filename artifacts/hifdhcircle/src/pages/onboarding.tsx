import { useLocation } from 'wouter';
import { Wordmark, StarMotif } from '@/components/brand';
import { ProfileForm } from '@/components/profile-form';

export default function Onboarding() {
  const [, setLocation] = useLocation();
  return (
    <div className="grain relative min-h-[100dvh] overflow-hidden bg-background">
      <div className="lattice-ink pointer-events-none absolute inset-0" />
      <StarMotif className="spin-slow pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] text-[hsl(var(--dawn)/0.35)]" />
      <div className="relative mx-auto max-w-2xl px-5 py-10 md:py-16">
        <Wordmark />
        <p className="rise mt-12 font-mono text-[11px] uppercase tracking-[0.22em] text-[hsl(var(--forest-2))]">Welcome</p>
        <h1 className="rise rise-1 mt-2 font-display text-4xl font-light leading-tight md:text-5xl">A few details, then your first plan.</h1>
        <p className="rise rise-2 mt-3 text-muted-foreground">You can change any of this later in settings.</p>
        <div className="rise rise-3 mt-10 rounded-3xl border border-card-border bg-card p-6 shadow-lg md:p-8">
          <ProfileForm submitLabel="Continue" onSaved={() => setLocation('/dashboard')} />
        </div>
        <button onClick={() => setLocation('/dashboard')} className="mt-6 text-sm text-muted-foreground hover:text-foreground" data-testid="button-skip-onboarding">Skip for now</button>
      </div>
    </div>
  );
}
