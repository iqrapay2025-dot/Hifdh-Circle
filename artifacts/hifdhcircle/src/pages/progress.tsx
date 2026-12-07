import { useMemo } from 'react';
import { Link } from 'wouter';
import { format, subDays } from 'date-fns';
import { LineChart } from 'lucide-react';
import { useGetLearning } from '@workspace/api-client-react';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle } from '@/components/brand';
import { OUTCOME_META, surahLabel, useChapterMap } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

export default function Progress() {
  const { data, isLoading, isError, refetch } = useGetLearning();
  const chapters = useChapterMap();

  const heat = useMemo(() => {
    const counts = new Map<string, number>();
    (data?.activity ?? []).forEach((a) => counts.set(a.date.slice(0, 10), (counts.get(a.date.slice(0, 10)) ?? 0) + 1));
    return Array.from({ length: 84 }, (_, i) => {
      const d = subDays(new Date(), 83 - i);
      const key = format(d, 'yyyy-MM-dd');
      return { key, d, n: counts.get(key) ?? 0 };
    });
  }, [data?.activity]);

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
            <PanelTitle aside={<span className="font-mono text-xs text-muted-foreground">last 12 weeks</span>}>Study days</PanelTitle>
            <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1" style={{ gridAutoColumns: 'minmax(14px,1fr)' }}>
              {heat.map((c) => (
                <div key={c.key} title={`${format(c.d, 'd MMM')}: ${c.n} activit${c.n === 1 ? 'y' : 'ies'}`}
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
                    const total = p.endAyah - p.startAyah + 1;
                    return (
                      <li key={p.id}>
                        <div className="flex justify-between text-sm"><Link href={`/plans/${p.id}`} className="font-semibold hover:underline">{p.name}</Link><span className="font-mono text-xs text-muted-foreground">{p.completedAyahs}/{total}</span></div>
                        <p className="text-xs text-muted-foreground">{surahLabel(chapters, p.surah)}</p>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(p.completedAyahs / total) * 100}%` }} /></div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <Panel>
            <PanelTitle>History</PanelTitle>
            {data.activity.length === 0 ? <p className="text-sm text-muted-foreground">Nothing recorded yet.</p> : (
              <ol className="divide-y divide-border">
                {data.activity.map((a) => (
                  <li key={a.id} className="flex justify-between gap-4 py-2.5 text-sm"><span>{a.title}</span><span className="shrink-0 font-mono text-xs text-muted-foreground">{format(new Date(a.date), 'd MMM yyyy, HH:mm')}</span></li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
