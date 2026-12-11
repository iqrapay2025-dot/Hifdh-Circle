import { Link } from 'wouter';
import { ArrowRight, BookOpen, Check, Flame, Plus, RefreshCcw, Sparkles, Users } from 'lucide-react';
import { useCompleteMemorisation, useGetLearning, type Plan } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle, Ring } from '@/components/brand';
import { PlanDialog } from '@/components/plan-dialog';
import { ReviewCard } from '@/components/review-card';
import { RuleNote, WatchList, overdueCount } from '@/components/watch-list';
import { useToast } from '@/hooks/use-toast';
import { errorMessage, fmtDay, fmtInstant, hourIn, isDue, planProgress, safeTz, useTimezone, taskPassageLabel, readerHref, surahLabel, todayISO, useChapterMap, useInvalidateLearning } from '@/lib/hifdh';

function greeting(tz: string) {
  const h = hourIn(tz);
  if (h < 5) return 'Peace be with you tonight';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function TodayTask({ plan }: { plan: Plan }) {
  const chapters = useChapterMap();
  const complete = useCompleteMemorisation();
  const invalidate = useInvalidateLearning();
  const { toast } = useToast();
  const next = plan.tasks.find((t) => !t.completed);
  if (!next) return null;
  const tz = useTimezone();
  const today = todayISO(tz);
  const isLate = next.date.slice(0, 10) < today;
  const isFuture = next.date.slice(0, 10) > today;
  const progress = planProgress(plan);
  const taskLabel = taskPassageLabel(next, plan.targetUnit);

  return (
    <div className="lift group rounded-2xl border border-card-border bg-card p-5" data-testid={`card-today-${plan.id}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{plan.name}</p>
          <p className="mt-1 font-display text-2xl font-medium">{surahLabel(chapters, plan.surah)}</p>
          <p className="text-sm text-muted-foreground">{taskLabel}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${isLate ? 'bg-[hsl(var(--rose)/0.12)] text-[hsl(var(--rose))]' : isFuture ? 'bg-secondary text-secondary-foreground' : 'bg-accent text-accent-foreground'}`}>
          {isLate ? 'catching up' : isFuture ? `next: ${fmtDay(next.date, tz, { weekday: 'short', day: 'numeric', month: 'short' })}` : 'today'}
        </span>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-[hsl(var(--dawn))] transition-transform duration-700" style={{ width: '100%', transform: `translateX(-${100 - (progress.completed / progress.total) * 100}%)` }} />
      </div>
      <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">{progress.completed} / {progress.total} {progress.unit}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={readerHref(plan.surah, next.startAyah, next.endAyah)} className="press inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted" data-testid={`link-read-task-${plan.id}`}>
          <BookOpen className="h-4 w-4" /> Read and listen
        </Link>
        <Button
          className="press rounded-full"
          disabled={complete.isPending}
          onClick={() =>
            complete.mutate({ id: plan.id, data: { taskId: next.id } }, {
              onSuccess: () => { invalidate(); toast({ title: 'Memorised', description: `${taskLabel} added to your revision queue.` }); },
              onError: (e) => toast({ title: 'Could not mark complete', description: errorMessage(e), variant: 'destructive' }),
            })
          }
          data-testid={`button-complete-${plan.id}`}
        >
          <Check className="mr-1.5 h-4 w-4" /> {complete.isPending ? 'Saving...' : 'Mark memorised'}
        </Button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading, isError, refetch } = useGetLearning();
  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const tz = safeTz(data.profile.timezone);
  const active = data.plans.filter((p) => p.status === 'active' && p.tasks.some((t) => !t.completed));
  const due = data.revisions.filter((r) => isDue(r.dueAt, tz)).sort((a, b) => (a.priority === 'high' ? -1 : 0) - (b.priority === 'high' ? -1 : 0) || +new Date(a.dueAt) - +new Date(b.dueAt));
  const totalAyahs = data.plans.reduce((s, p) => s + (p.endAyah - p.startAyah + 1), 0);
  const name = data.profile.displayName;
  const fresh = data.plans.length === 0;

  return (
    <div>
      <PageHeader
        eyebrow={fmtDay(todayISO(tz), tz, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={<>{greeting(tz)}{name ? <>, <span className="text-primary">{name}</span></> : ''}.</>}
        sub={fresh ? 'Your space is ready. Begin with one small passage and the rest will follow.' : `${active.length} portion${active.length === 1 ? '' : 's'} to memorise and ${due.length} passage${due.length === 1 ? '' : 's'} to revise today.`}
        actions={<PlanDialog trigger={<Button className="press rounded-full" data-testid="button-new-plan"><Plus className="mr-1.5 h-4 w-4" /> New plan</Button>} />}
      />

      {!name && (
        <Link href="/onboarding" className="rise mb-6 flex items-center justify-between gap-4 rounded-2xl bg-sidebar p-5 text-sidebar-foreground" data-testid="link-finish-onboarding">
          <span className="flex items-center gap-3"><Sparkles className="h-5 w-5 text-sidebar-primary" /> Finish setting up: your name, timezone and study days.</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Panel className="rise rise-1">
            <PanelTitle aside={<Link href="/plans" className="text-sm font-semibold text-primary hover:underline" data-testid="link-all-plans">All plans</Link>}>Memorise today</PanelTitle>
            {fresh ? (
              <EmptyState
                icon={<BookOpen className="h-5 w-5" />}
                title="No plan yet"
                body="Choose a surah and a pace. HifdhCircle will lay out your sessions and bring each one here on its day."
                action={<PlanDialog trigger={<Button className="press rounded-full" data-testid="button-empty-new-plan"><Plus className="mr-1.5 h-4 w-4" /> Create your first plan</Button>} />}
              />
            ) : active.length === 0 ? (
              <p className="rounded-xl bg-muted/60 p-5 text-sm text-muted-foreground">No pending memorisation. Your active plans are complete or paused. Revision is where the work continues.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">{active.map((p) => <TodayTask key={p.id} plan={p} />)}</div>
            )}
          </Panel>

          <Panel className="rise rise-2">
            <PanelTitle aside={<Link href="/revision" className="text-sm font-semibold text-primary hover:underline" data-testid="link-revision-queue">Full queue</Link>}>Revise today{overdueCount(data.revisions, tz) > 0 && <span className="ml-2 rounded-full bg-[hsl(var(--rose)/0.12)] px-2 py-0.5 align-middle font-mono text-[11px] text-[hsl(var(--rose))]" data-testid="badge-overdue">{overdueCount(data.revisions, tz)} overdue</span>}</PanelTitle>
            {due.length === 0 ? (
              <div className="flex items-center gap-4 rounded-xl bg-[hsl(var(--sage)/0.08)] p-5">
                <RefreshCcw className="h-5 w-5 shrink-0 text-[hsl(var(--sage))]" />
                <p className="text-sm text-muted-foreground">{data.revisions.length === 0 ? 'Passages you mark memorised will appear here when they are due.' : 'Nothing due right now. Your next revisions are scheduled.'}</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">{due.slice(0, 4).map((r) => <ReviewCard key={r.id} revision={r} compact />)}</div>
            )}
            <div className="mt-5 space-y-3">
              <WatchList revisions={data.revisions} tz={tz} />
              {data.revisions.length > 0 && <RuleNote intervals={data.profile.intervals} />}
            </div>
          </Panel>
        </div>

        <aside className="space-y-6">
          <Panel className="rise rise-2 flex flex-col items-center text-center">
            <Ring value={totalAyahs ? data.memorisedAyahs / totalAyahs : 0} size={140}>
              <div>
                <p className="font-display text-4xl font-medium" data-testid="text-memorised-ayahs">{data.memorisedAyahs}</p>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">ayahs</p>
              </div>
            </Ring>
            <p className="mt-3 text-sm text-muted-foreground">{totalAyahs ? `memorised across ${totalAyahs} ayahs in your plans` : 'memorised so far'}</p>
            <div className="mt-5 flex w-full items-center justify-between rounded-xl bg-[hsl(var(--dawn-soft)/0.5)] px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-semibold"><Flame className="h-4 w-4 text-[hsl(var(--dawn))]" /> Study streak</span>
              <span className="font-mono text-lg" data-testid="text-streak">{data.streak} day{data.streak === 1 ? '' : 's'}</span>
            </div>
          </Panel>

          <Panel className="rise rise-3">
            <PanelTitle aside={<Link href="/circles" className="text-sm font-semibold text-primary hover:underline">Open</Link>}>Your circles</PanelTitle>
            {data.circles.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                <p>Study alongside family or friends, privately.</p>
                <Link href="/circles" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-primary" data-testid="link-start-circle"><Users className="h-4 w-4" /> Create or join a circle</Link>
              </div>
            ) : (
              <ul className="space-y-2">
                {data.circles.map((c) => (
                  <li key={c.id}>
                    <Link href={`/circles/${c.id}`} className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-muted" data-testid={`link-circle-${c.id}`}>
                      <span className="font-semibold">{c.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{c.members.length} member{c.members.length === 1 ? '' : 's'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel className="rise rise-4">
            <PanelTitle>Recent</PanelTitle>
            {data.activity.length === 0 ? (
              <p className="text-sm text-muted-foreground">Your learning history will gather here.</p>
            ) : (
              <ol className="relative space-y-3 border-l border-border pl-4">
                {data.activity.slice(0, 6).map((a) => (
                  <li key={a.id} className="relative text-sm">
                    <span className="absolute -left-[21px] top-1.5 h-2 w-2 rotate-45 bg-[hsl(var(--dawn))]" />
                    <p>{a.title}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{fmtInstant(a.date, tz)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
