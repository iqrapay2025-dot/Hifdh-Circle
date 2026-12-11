import { Link } from 'wouter';
import { ArrowUpRight, CalendarRange, Plus } from 'lucide-react';
import { useGetLearning } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, PageHeader, PageSkeleton } from '@/components/brand';
import { PlanDialog } from '@/components/plan-dialog';
import { DAY_SHORT, planPassageLabel, planProgress, surahLabel, useChapterMap } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

export default function Plans() {
  const { data, isLoading, isError, refetch } = useGetLearning();
  const chapters = useChapterMap();
  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const newBtn = <Button className="press rounded-full" data-testid="button-new-plan"><Plus className="mr-1.5 h-4 w-4" /> New plan</Button>;

  return (
    <div>
      <PageHeader eyebrow="Hifdh plans" title="What you are carrying." sub="Each plan is a passage and a pace. Pause one when life gets full; nothing is lost." actions={<PlanDialog trigger={newBtn} />} />
      {data.plans.length === 0 ? (
        <EmptyState icon={<CalendarRange className="h-5 w-5" />} title="Your first plan starts here" body="Short surahs and small daily portions tend to stick. You can always add more later." action={<PlanDialog trigger={<Button className="press rounded-full" data-testid="button-empty-new-plan"><Plus className="mr-1.5 h-4 w-4" /> Create a plan</Button>} />} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {data.plans.map((p, i) => {
            const progress = planProgress(p);
            const pct = Math.round((progress.completed / progress.total) * 100);
            const done = p.tasks.filter((t) => t.completed).length;
            return (
              <Link key={p.id} href={`/plans/${p.id}`} className={cn('rise lift group relative block overflow-hidden rounded-2xl border border-card-border bg-card p-6', `rise-${Math.min(i + 1, 4)}`)} data-testid={`card-plan-${p.id}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{surahLabel(chapters, p.surah)} · {planPassageLabel(p)}</p>
                    <h3 className="mt-1 font-display text-2xl font-medium">{p.name}</h3>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <div className="mt-6 flex items-end justify-between">
                  <span className="font-display text-5xl font-light">{pct}<span className="text-2xl text-muted-foreground">%</span></span>
                  <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', p.status === 'paused' ? 'bg-secondary text-muted-foreground' : pct === 100 ? 'bg-[hsl(var(--sage)/0.14)] text-[hsl(var(--sage))]' : 'bg-accent text-accent-foreground')}>
                    {p.status === 'paused' ? 'Paused' : pct === 100 ? 'Complete' : 'Active'}
                  </span>
                </div>
                <div className="mt-3 flex gap-0.5">
                  {p.tasks.slice(0, 60).map((t) => <span key={t.id} className={cn('h-2 flex-1 rounded-sm', t.completed ? 'bg-[hsl(var(--dawn))]' : 'bg-muted')} />)}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{done} of {p.tasks.length} sessions · {p.dailyTarget} {progress.unit} per session · {p.studyDays.map((d) => DAY_SHORT[d]).join(' ')}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
