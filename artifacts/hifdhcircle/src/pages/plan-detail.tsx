import { useState } from 'react';
import { Link, useParams } from 'wouter';
import { ArrowLeft, BookOpen, Check, MessageSquareText, Pause, Pencil, Play } from 'lucide-react';
import { useCompleteMemorisation, useGetLearning, useUpdatePlan } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState, ErrorState, PageSkeleton, Panel, PanelTitle, Ring } from '@/components/brand';
import { useToast } from '@/hooks/use-toast';
import { DAY_SHORT, errorMessage, expectedFinish, feedbackHref, fmtDay, rangeLabel, readerHref, safeTz, surahLabel, todayISO, useChapterMap, useInvalidateLearning } from '@/lib/hifdh';
import { DayPicker } from '@/components/plan-dialog';
import type { PlanUpdate } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';

export default function PlanDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, refetch } = useGetLearning();
  const chapters = useChapterMap();
  const update = useUpdatePlan();
  const complete = useCompleteMemorisation();
  const invalidate = useInvalidateLearning();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState(1);
  const [eStart, setEStart] = useState('');
  const [eDays, setEDays] = useState<number[]>([]);
  const [eTargetDate, setETargetDate] = useState('');

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;
  const plan = data.plans.find((p) => p.id === id);
  if (!plan) return <EmptyState title="Plan not found" body="It may belong to another account, or the link is incomplete." action={<Link href="/plans" className="font-semibold text-primary">Back to plans</Link>} />;

  const total = plan.endAyah - plan.startAyah + 1;
  const next = plan.tasks.find((t) => !t.completed);
  const tz = safeTz(data.profile.timezone);
  const today = todayISO(tz);
  const lastTask = plan.tasks[plan.tasks.length - 1];
  const actualFinish = lastTask ? lastTask.date.slice(0, 10) : null;
  const goal = plan.targetDate ? plan.targetDate.slice(0, 10) : null;
  const pending = plan.tasks.filter((t) => !t.completed).length;
  const editFinish = expectedFinish(eStart, Math.ceil((total - plan.completedAyahs) / Math.max(1, target)), eDays);
  const paused = plan.status === 'paused';

  const save = (body: PlanUpdate, msg: string) =>
    update.mutate({ id: plan.id, data: body }, {
      onSuccess: () => { invalidate(); toast({ title: msg }); setEditing(false); },
      onError: (e) => toast({ title: 'Update failed', description: errorMessage(e), variant: 'destructive' }),
    });

  return (
    <div>
      <Link href="/plans" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" data-testid="link-back-plans"><ArrowLeft className="h-4 w-4" /> Plans</Link>
      <header className="rise mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[hsl(var(--forest-2))]">{surahLabel(chapters, plan.surah)} · {rangeLabel(plan.startAyah, plan.endAyah)}</p>
          <h1 className="mt-2 font-display text-4xl font-medium tracking-tight md:text-5xl" data-testid="text-plan-name">{plan.name}</h1>
          <p className="mt-2 text-muted-foreground">Started {fmtDay(plan.startDate, tz, { day: 'numeric', month: 'long', year: 'numeric' })} · {plan.dailyTarget} ayahs per session · {plan.studyDays.map((d) => DAY_SHORT[d]).join(', ')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="press rounded-full" onClick={() => { setName(plan.name); setTarget(plan.dailyTarget); setEStart((next?.date ?? plan.startDate).slice(0, 10)); setEDays(plan.studyDays); setETargetDate(plan.targetDate ? plan.targetDate.slice(0, 10) : ''); setEditing(true); }} data-testid="button-edit-plan"><Pencil className="mr-1.5 h-4 w-4" /> Edit</Button>
          <Button variant="outline" className="press rounded-full" disabled={update.isPending} onClick={() => save({ status: paused ? 'active' : 'paused' }, paused ? 'Plan resumed' : 'Plan paused')} data-testid="button-toggle-pause">
            {paused ? <><Play className="mr-1.5 h-4 w-4" /> Resume</> : <><Pause className="mr-1.5 h-4 w-4" /> Pause</>}
          </Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="space-y-6">
          <Panel className="flex flex-col items-center text-center">
            <Ring value={plan.completedAyahs / total} size={150}>
              <div><p className="font-display text-4xl">{plan.completedAyahs}</p><p className="text-xs text-muted-foreground">of {total} ayahs</p></div>
            </Ring>
            {paused && <p className="mt-4 rounded-full bg-secondary px-3 py-1 text-xs font-semibold">Paused. Tasks wait for you.</p>}
            {actualFinish && (
              <div className="mt-4 w-full rounded-2xl bg-muted px-4 py-3 text-left text-sm" data-testid="text-plan-finish">
                <p><span className="text-muted-foreground">Last scheduled session:</span> <strong>{fmtDay(actualFinish, tz, { day: 'numeric', month: 'short', year: 'numeric' })}</strong></p>
                {goal ? (
                  <p className={cn('mt-1 font-semibold', actualFinish <= goal ? 'text-[hsl(var(--forest-2))]' : 'text-[hsl(var(--rose))]')}>
                    Target {fmtDay(goal, tz, { day: 'numeric', month: 'short', year: 'numeric' })}: {actualFinish <= goal ? 'on track' : 'schedule runs past it'}
                  </p>
                ) : <p className="mt-1 text-xs text-muted-foreground">No target date set.</p>}
              </div>
            )}
          </Panel>
          {next ? (
            <Panel className="bg-sidebar text-sidebar-foreground">
              <p className="font-mono text-[11px] uppercase tracking-wider text-sidebar-primary">Next session</p>
              <p className="mt-2 font-display text-2xl">{rangeLabel(next.startAyah, next.endAyah)}</p>
              <p className="text-sm text-sidebar-foreground/60">{fmtDay(next.date, tz, { weekday: 'long', day: 'numeric', month: 'short' })}</p>
              <div className="mt-4 flex flex-col gap-2">
                <Link href={readerHref(plan.surah, next.startAyah, next.endAyah)} className="press inline-flex items-center justify-center gap-1.5 rounded-full border border-sidebar-border px-4 py-2 text-sm font-semibold hover:bg-sidebar-accent" data-testid="link-read-next"><BookOpen className="h-4 w-4" /> Read and listen</Link>
                <button
                  disabled={complete.isPending || paused}
                  onClick={() => complete.mutate({ id: plan.id, data: { taskId: next.id } }, {
                    onSuccess: () => { invalidate(); toast({ title: 'Memorised', description: 'Added to your revision queue.' }); },
                    onError: (e) => toast({ title: 'Could not mark complete', description: errorMessage(e), variant: 'destructive' }),
                  })}
                  className="press inline-flex items-center justify-center gap-1.5 rounded-full bg-sidebar-primary px-4 py-2 text-sm font-semibold text-sidebar-primary-foreground disabled:opacity-50"
                  data-testid="button-complete-next"
                ><Check className="h-4 w-4" /> {complete.isPending ? 'Saving...' : 'Mark memorised'}</button>
              </div>
            </Panel>
          ) : (
            <Panel><p className="font-display text-xl">Every session complete.</p><p className="mt-1 text-sm text-muted-foreground">The passages now live in your revision queue.</p></Panel>
          )}
        </div>

        <Panel>
          <PanelTitle aside={<span className="font-mono text-xs text-muted-foreground">{plan.tasks.filter((t) => t.completed).length}/{plan.tasks.length}</span>}>Sessions</PanelTitle>
          <ol className="divide-y divide-border">
            {plan.tasks.map((t, i) => {
              const isNext = next?.id === t.id;
              const late = !t.completed && t.date.slice(0, 10) < today;
              return (
                <li key={t.id} className={cn('flex items-center gap-4 py-3', isNext && '-mx-3 rounded-xl bg-accent/60 px-3')} data-testid={`row-task-${t.id}`}>
                  <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-xs', t.completed ? 'bg-[hsl(var(--dawn))] text-[hsl(var(--ink))]' : 'bg-muted text-muted-foreground')}>
                    {t.completed ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <div className="flex-1">
                    <p className={cn('text-sm font-semibold', t.completed && 'text-muted-foreground line-through decoration-[hsl(var(--dawn))]')}>{rangeLabel(t.startAyah, t.endAyah)}</p>
                    <p className={cn('font-mono text-[11px]', late ? 'text-[hsl(var(--rose))]' : 'text-muted-foreground')}>{fmtDay(t.date, tz, { weekday: 'short', day: 'numeric', month: 'short' })}{late ? ' · behind' : ''}</p>
                  </div>
                  {t.completed && <Link href={feedbackHref(data.revisions.find(r => r.surah === plan.surah && r.startAyah === t.startAyah && r.endAyah === t.endAyah)?.id)} className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Ask for teacher feedback" data-testid={`link-feedback-task-${t.id}`}><MessageSquareText className="h-4 w-4" /></Link>}
                  <Link href={readerHref(plan.surah, t.startAyah, t.endAyah)} className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Open in reader" data-testid={`link-read-task-${t.id}`}><BookOpen className="h-4 w-4" /></Link>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="font-display text-2xl font-medium">Edit plan</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="edit-name">Name</Label><Input id="edit-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} data-testid="input-edit-name" /></div>
            <div className="space-y-1.5"><Label htmlFor="edit-target">Ayahs per session</Label><Input id="edit-target" type="number" min={1} max={100} value={target} onChange={(e) => setTarget(Number(e.target.value))} data-testid="input-edit-target" />
              <p className="text-xs text-muted-foreground">Remaining sessions are re-laid out by the server.</p></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label htmlFor="edit-start">Next session date</Label><Input id="edit-start" type="date" value={eStart} onChange={(e) => setEStart(e.target.value)} data-testid="input-edit-start" /></div>
              <div className="space-y-1.5"><Label htmlFor="edit-target-date">Target date</Label>
                <div className="flex gap-1"><Input id="edit-target-date" type="date" value={eTargetDate} onChange={(e) => setETargetDate(e.target.value)} data-testid="input-edit-target-date" />
                {eTargetDate && <button type="button" onClick={() => setETargetDate('')} className="rounded-md px-2 text-xs font-semibold text-muted-foreground hover:bg-muted" data-testid="button-clear-edit-target">Clear</button>}</div></div>
            </div>
            <p className="text-xs text-muted-foreground">Start date only moves the {pending} pending session{pending === 1 ? '' : 's'}. Completed sessions keep their records.</p>
            <div className="space-y-1.5"><Label>Study days</Label><DayPicker value={eDays} onChange={setEDays} testPrefix="edit-day" /></div>
            {editFinish && <p className="rounded-xl bg-accent/60 px-3 py-2 text-sm" data-testid="text-edit-estimate">Expected last session around <strong>{fmtDay(editFinish, tz, { day: 'numeric', month: 'short', year: 'numeric' })}</strong>{eTargetDate ? (editFinish <= eTargetDate ? ', before your target.' : ', after your target. The server may reject this.') : '.'}</p>}
            <Button className="press w-full" disabled={!name.trim() || target < 1 || target > 100 || eDays.length === 0 || !eStart || update.isPending} onClick={() => save({ name: name.trim(), dailyTarget: target, startDate: eStart, studyDays: eDays, targetDate: eTargetDate || null }, 'Plan updated')} data-testid="button-save-plan">
              {update.isPending ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
