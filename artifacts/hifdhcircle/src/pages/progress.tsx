import { useMemo } from 'react';
import { Link } from 'wouter';
import { LineChart } from 'lucide-react';
import { useGetLearning } from '@workspace/api-client-react';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle } from '@/components/brand';
import { OUTCOME_META, addDaysKey, dayKeyIn, fmtDay, fmtInstant, planProgress, safeTz, todayIn, surahLabel, useChapterMap } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

export default function Progress() {
  const { data, isLoading, isError, refetch } = useGetLearning();
  const chapters = useChapterMap();

  const tz = safeTz(data?.profile.timezone);
  const heat = useMemo(() => {
    const counts = new Map<string, number>();
    (data?.activity ?? []).forEach((a) => { const k = dayKeyIn(a.date, tz); counts.set(k, (counts.get(k) ?? 0) + 1); });
    const today = todayIn(tz);
    return Array.from({ length: 84 }, (_, i) => {
      const key = addDaysKey(today, -(83 - i));
      return { key, n: counts.get(key) ?? 0 };
    });
  }, [data?.activity, tz]);

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const outcomes = { strong: 0, needs_practice: 0, weak: 0 } as Record<string, number>;
  data.reviews.forEach((r) => { if (r.outcome in outcomes) outcomes[r.outcome]++; });
  const totalReviews = data.reviews.length;
  const empty = data.plans.length === 0 && totalReviews === 0 && data.activity.length === 0;

  return (
    <div>
      <PageHeader eyebrow="Progress" title="Your learning, as it happened." sub="Everything here comes from what you recorded. Review outcomes are your own self-assessment, not an objective measure of memory." />
      {empty ? (
        <EmptyState icon={<LineChart className="h-5 w-5" />} title="Your history starts with one session" body="Mark a portion memorised or complete a revision, and it will show up here." action={<Link href="/plans" className="press rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground" data-testid="link-start-plan">Start a plan</Link>} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[['Ayahs memorised', data.memorisedAyahs], ['Reviews recorded', totalReviews], ['Current streak', `${data.streak}d`]].map(([l, v], i) => (
              <Panel key={l as string} className={`rise rise-${i + 1}`}>
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{l}</p>
                <p className="mt-2 font-display text-5xl font-light" data-testid={`text-stat-${i}`}>{v}</p>
              </Panel>
            ))}
          </div>

          <Panel>
            <PanelTitle>Learning milestones</PanelTitle>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Created your first plan', reached: data.plans.length > 0 },
                { label: 'Memorised your first portion', reached: data.memorisedAyahs > 0 },
                { label: 'Recorded your first revision', reached: totalReviews > 0 },
                { label: 'Joined a private circle', reached: data.circles.length > 0 },
              ].map(milestone => (
                <li key={milestone.label} className="flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3 text-sm">
                  <span>{milestone.label}</span>
                  <span className={cn('shrink-0 rounded-full px-2 py-1 text-xs font-semibold', milestone.reached ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{milestone.reached ? 'Reached' : 'Not yet'}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <PanelTitle aside={<span className="font-mono text-xs text-muted-foreground">last 12 weeks</span>}>Study days</PanelTitle>
            <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1" style={{ gridAutoColumns: 'minmax(14px,1fr)' }}>
              {heat.map((c) => (
                <div key={c.key} title={`${fmtDay(c.key, tz)}: ${c.n} activit${c.n === 1 ? 'y' : 'ies'}`}
                  className={cn('aspect-square rounded-[3px] transition-transform hover:scale-125', c.n === 0 ? 'bg-muted' : c.n === 1 ? 'bg-[hsl(var(--dawn)/0.4)]' : c.n < 4 ? 'bg-[hsl(var(--dawn)/0.7)]' : 'bg-[hsl(var(--dawn))]')} />
              ))}
            </div>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel>
              <PanelTitle>Review outcomes</PanelTitle>
              {totalReviews === 0 ? <p className="text-sm text-muted-foreground">No reviews yet.</p> : (
                <>
                  <div className="flex h-4 overflow-hidden rounded-full">
                    {(['strong', 'needs_practice', 'weak'] as const).map((o) => outcomes[o] > 0 && (
                      <div key={o} className={OUTCOME_META[o].dot} style={{ width: `${(outcomes[o] / totalReviews) * 100}%` }} />
                    ))}
                  </div>
                  <ul className="mt-4 space-y-2 text-sm">
                    {(['strong', 'needs_practice', 'weak'] as const).map((o) => (
                      <li key={o} className="flex items-center justify-between"><span className="flex items-center gap-2"><span className={cn('h-2 w-2 rounded-full', OUTCOME_META[o].dot)} />{OUTCOME_META[o].label}</span><span className="font-mono">{outcomes[o]}</span></li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>
            <Panel>
              <PanelTitle>By plan</PanelTitle>
              {data.plans.length === 0 ? <p className="text-sm text-muted-foreground">No plans yet.</p> : (
                <ul className="space-y-4">
                  {data.plans.map((p) => {
                    const progress = planProgress(p);
                    return (
                      <li key={p.id}>
                        <div className="flex justify-between text-sm"><Link href={`/plans/${p.id}`} className="font-semibold hover:underline">{p.name}</Link><span className="font-mono text-xs text-muted-foreground">{progress.completed}/{progress.total} {progress.unit}</span></div>
                        <p className="text-xs text-muted-foreground">{surahLabel(chapters, p.surah)}</p>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(progress.completed / progress.total) * 100}%` }} /></div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          {data.reviews.some((r) => r.note) && (
            <Panel>
              <PanelTitle aside={<span className="font-mono text-xs text-muted-foreground">only you can see these</span>}>Your private review notes</PanelTitle>
              <ol className="divide-y divide-border">
                {data.reviews.filter((r) => r.note).map((r) => (
                  <li key={r.id} className="py-3 text-sm" data-testid={`row-note-${r.id}`}>
                    <div className="flex justify-between gap-4"><span className="font-semibold">{surahLabel(chapters, r.surah)} <span className="font-normal text-muted-foreground">{r.startAyah}&ndash;{r.endAyah}</span></span><span className="shrink-0 font-mono text-xs text-muted-foreground">{fmtDay(r.completedAt, tz)}</span></div>
                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground"><span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">Private</span>{r.note}</p>
                  </li>
                ))}
              </ol>
            </Panel>
          )}

          <Panel>
            <PanelTitle>History</PanelTitle>
            {data.activity.length === 0 ? <p className="text-sm text-muted-foreground">Nothing recorded yet.</p> : (
              <ol className="divide-y divide-border">
                {data.activity.map((a) => (
                  <li key={a.id} className="flex justify-between gap-4 py-2.5 text-sm"><span>{a.title}</span><span className="shrink-0 font-mono text-xs text-muted-foreground">{fmtInstant(a.date, tz, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
