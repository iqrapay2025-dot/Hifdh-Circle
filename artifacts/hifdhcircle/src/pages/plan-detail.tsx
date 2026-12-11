import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowLeft, BookOpen, Check, MessageSquareText, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import { useCompleteMemorisation, useDeletePlan, useGetChapters, useGetLearning, useGetSurahPages, useUpdatePlan } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { EmptyState, ErrorState, PageSkeleton, Panel, PanelTitle, Ring } from '@/components/brand';
import { useToast } from '@/hooks/use-toast';
import { DAY_SHORT, errorMessage, expectedFinish, feedbackHref, fmtDay, planPassageLabel, planProgress, readerHref, safeTz, surahLabel, taskPassageLabel, todayISO, useChapterMap, useInvalidateLearning } from '@/lib/hifdh';
import { DayPicker, PlanUnitPicker, selectClass } from '@/components/plan-dialog';
import type { PlanUpdate } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';

export default function PlanDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, refetch } = useGetLearning();
  const { data: chapterList, isLoading: chaptersLoading } = useGetChapters();
  const chapters = useChapterMap();
  const update = useUpdatePlan();
  const remove = useDeletePlan();
  const complete = useCompleteMemorisation();
  const invalidate = useInvalidateLearning();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState('');
  const [eSurah, setESurah] = useState(1);
  const [eTargetUnit, setETargetUnit] = useState<'ayah' | 'page'>('ayah');
  const [eStartAyah, setEStartAyah] = useState(1);
  const [eEndAyah, setEEndAyah] = useState(1);
  const [eStartPage, setEStartPage] = useState(0);
  const [eEndPage, setEEndPage] = useState(0);
  const [target, setTarget] = useState(1);
  const [eStart, setEStart] = useState('');
  const [eDays, setEDays] = useState<number[]>([]);
  const [eTargetDate, setETargetDate] = useState('');
  const pageQuery = useGetSurahPages({ surah: eSurah }, { query: { enabled: editing && eTargetUnit === 'page' } });
  const pageData = pageQuery.data?.surah === eSurah ? pageQuery.data : undefined;

  useEffect(() => {
    if (editing && eTargetUnit === 'page' && pageData?.pages.length && (!eStartPage || !eEndPage)) {
      setEStartPage(pageData.pages[0].page);
      setEEndPage(pageData.pages.at(-1)!.page);
    }
  }, [editing, eTargetUnit, eStartPage, eEndPage, pageData]);

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;
  const plan = data.plans.find((p) => p.id === id);
  if (!plan) return <EmptyState title="Plan not found" body="It may belong to another account, or the link is incomplete." action={<Link href="/plans" className="font-semibold text-primary">Back to plans</Link>} />;

  const progress = planProgress(plan);
  const total = progress.total;
  const completedUnits = progress.completed;
  const targetUnit = plan.targetUnit ?? 'ayah';
  const next = plan.tasks.find((t) => !t.completed);
  const passageLocked = plan.completedAyahs > 0 || plan.tasks.some((task) => task.completed);
  const selectedChapter = chapterList?.find((chapter) => chapter.id === eSurah);
  const editMax = selectedChapter?.versesCount ?? 286;
  const tz = safeTz(data.profile.timezone);
  const today = todayISO(tz);
  const lastTask = plan.tasks[plan.tasks.length - 1];
  const actualFinish = lastTask ? lastTask.date.slice(0, 10) : null;
  const goal = plan.targetDate ? plan.targetDate.slice(0, 10) : null;
  const pending = plan.tasks.filter((t) => !t.completed).length;
  const selectedPages = pageData?.pages.filter((page) => page.page >= eStartPage && page.page <= eEndPage) ?? [];
  const editPageRangeValid = !!pageData && eStartPage > 0 && eEndPage >= eStartPage && selectedPages.length === eEndPage - eStartPage + 1 && selectedPages[0]?.page === eStartPage && selectedPages.at(-1)?.page === eEndPage;
  const editStartAyah = eTargetUnit === 'page' ? selectedPages[0]?.startAyah ?? 0 : eStartAyah;
  const editEndAyah = eTargetUnit === 'page' ? selectedPages.at(-1)?.endAyah ?? 0 : eEndAyah;
  const editPassageValid = eTargetUnit === 'page' ? editPageRangeValid : Number.isInteger(eStartAyah) && Number.isInteger(eEndAyah) && eStartAyah >= 1 && eStartAyah <= eEndAyah && eEndAyah <= editMax;
  const passageChanged = eTargetUnit !== targetUnit ||
    eSurah !== plan.surah ||
    editStartAyah !== plan.startAyah ||
    editEndAyah !== plan.endAyah ||
    (eTargetUnit === 'page' && (eStartPage !== plan.startPage || eEndPage !== plan.endPage));
  const remainingUnits = passageLocked ? total - completedUnits : eTargetUnit === 'page' ? eEndPage - eStartPage + 1 : eEndAyah - eStartAyah + 1;
  const editFinish = expectedFinish(eStart, Math.ceil(remainingUnits / Math.max(1, target)), eDays);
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
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[hsl(var(--forest-2))]">{surahLabel(chapters, plan.surah)} · {planPassageLabel(plan)}</p>
          <h1 className="mt-2 font-display text-4xl font-medium tracking-tight md:text-5xl" data-testid="text-plan-name">{plan.name}</h1>
          <p className="mt-2 text-muted-foreground">Started {fmtDay(plan.startDate, tz, { day: 'numeric', month: 'long', year: 'numeric' })} · {plan.dailyTarget} {progress.unit} per session · {plan.studyDays.map((d) => DAY_SHORT[d]).join(', ')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="press rounded-full" onClick={() => { setName(plan.name); setESurah(plan.surah); setETargetUnit(targetUnit); setEStartAyah(plan.startAyah); setEEndAyah(plan.endAyah); setEStartPage(plan.startPage ?? 0); setEEndPage(plan.endPage ?? 0); setTarget(plan.dailyTarget); setEStart((next?.date ?? plan.startDate).slice(0, 10)); setEDays(plan.studyDays); setETargetDate(plan.targetDate ? plan.targetDate.slice(0, 10) : ''); setEditing(true); }} data-testid="button-edit-plan"><Pencil className="mr-1.5 h-4 w-4" /> Edit</Button>
          <Button variant="outline" className="press rounded-full" disabled={update.isPending} onClick={() => save({ status: paused ? 'active' : 'paused' }, paused ? 'Plan resumed' : 'Plan paused')} data-testid="button-toggle-pause">
            {paused ? <><Play className="mr-1.5 h-4 w-4" /> Resume</> : <><Pause className="mr-1.5 h-4 w-4" /> Pause</>}
          </Button>
          <Button variant="outline" className="press rounded-full border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteOpen(true)} data-testid="button-delete-plan"><Trash2 className="mr-1.5 h-4 w-4" /> Delete plan</Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="space-y-6">
          <Panel className="flex flex-col items-center text-center">
            <Ring value={completedUnits / total} size={150}>
              <div><p className="font-display text-4xl">{completedUnits}</p><p className="text-xs text-muted-foreground">of {total} {progress.unit}</p></div>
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
                <p className="mt-2 font-display text-2xl">{taskPassageLabel(next, targetUnit)}</p>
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
                    <p className={cn('text-sm font-semibold', t.completed && 'text-muted-foreground line-through decoration-[hsl(var(--dawn))]')}>{taskPassageLabel(t, targetUnit)}</p>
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
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle className="font-display text-2xl font-medium">Edit plan</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="edit-name">Name</Label><Input id="edit-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} data-testid="input-edit-name" /></div>
            <PlanUnitPicker value={eTargetUnit} onChange={(unit) => {
              if (unit !== eTargetUnit) setTarget(unit === 'page' ? 1 : 3);
              setETargetUnit(unit);
              if (unit === 'page' && pageData?.pages.length && (!eStartPage || !eEndPage)) {
                setEStartPage(pageData.pages[0].page);
                setEEndPage(pageData.pages.at(-1)!.page);
              }
            }} disabled={passageLocked} />
            <div className="space-y-1.5">
              <Label htmlFor="edit-surah">Surah</Label>
              <select
                id="edit-surah"
                className={selectClass}
                value={eSurah}
                disabled={passageLocked || chaptersLoading || !chapterList?.length}
                onChange={(event) => {
                  const nextSurah = Number(event.target.value);
                  const nextChapter = chapterList?.find((chapter) => chapter.id === nextSurah);
                  const oldDefaultName = chapters.get(plan.surah)?.name;
                  if (name === oldDefaultName && nextChapter) setName(nextChapter.name);
                  setESurah(nextSurah);
                  setEStartAyah(1);
                  setEEndAyah(nextChapter?.versesCount ?? 1);
                  setEStartPage(0);
                  setEEndPage(0);
                }}
                data-testid="select-edit-surah"
              >
                {(chapterList ?? []).map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>{chapter.id}. {chapter.name} ({chapter.versesCount} ayahs)</option>
                ))}
              </select>
              {passageLocked ? (
                <p className="rounded-xl bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground" data-testid="text-passage-locked">This plan already has memorised sessions. To change its Surah, range or unit, delete this plan and start a new one. Your memorisation and review history will be kept.</p>
              ) : (
                <p className="text-xs text-muted-foreground">Changing the Surah starts with its full range; adjust the selected range below.</p>
              )}
            </div>
            {eTargetUnit === 'page' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-from-page">From page</Label>
                    <Input id="edit-from-page" type="number" step={1} inputMode="numeric" min={pageData?.pages[0]?.page ?? 1} max={pageData?.pages.at(-1)?.page ?? 604} value={eStartPage || ''} disabled={passageLocked || !pageData} onChange={(e) => setEStartPage(Number(e.target.value))} data-testid="input-edit-from-page" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-to-page">To page</Label>
                    <Input id="edit-to-page" type="number" step={1} inputMode="numeric" min={eStartPage || 1} max={pageData?.pages.at(-1)?.page ?? 604} value={eEndPage || ''} disabled={passageLocked || !pageData} onChange={(e) => setEEndPage(Number(e.target.value))} data-testid="input-edit-to-page" />
                  </div>
                </div>
                {pageQuery.isLoading ? (
                  <p className="text-xs text-muted-foreground" role="status">Loading verified Mushaf page boundaries…</p>
                ) : pageQuery.isError ? (
                  <p className="text-xs text-destructive" role="alert">Page boundaries could not be loaded. Try again or choose Ayahs instead.</p>
                ) : (
                  <p className="text-xs text-muted-foreground">Standard Madani Mushaf page numbers. This range includes only Ayahs from the selected Surah when a page crosses Surahs.</p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-from-ayah">From Ayah</Label>
                  <Input id="edit-from-ayah" type="number" min={1} max={editMax} value={eStartAyah} disabled={passageLocked || chaptersLoading} onChange={(e) => setEStartAyah(Number(e.target.value))} data-testid="input-edit-from-ayah" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-to-ayah">To Ayah</Label>
                  <Input id="edit-to-ayah" type="number" min={eStartAyah} max={editMax} value={eEndAyah} disabled={passageLocked || chaptersLoading} onChange={(e) => setEEndAyah(Number(e.target.value))} data-testid="input-edit-to-ayah" />
                </div>
              </div>
            )}
            {!editPassageValid && <p className="text-xs font-medium text-destructive" role="alert" data-testid="text-edit-range-error">Choose a valid {eTargetUnit === 'page' ? 'page' : 'Ayah'} range within this Surah.</p>}
            <div className="space-y-1.5"><Label htmlFor="edit-target">{eTargetUnit === 'page' ? 'Pages per session' : 'Ayahs per session'}</Label><Input id="edit-target" type="number" step={1} min={1} max={100} value={target} onChange={(e) => setTarget(Number(e.target.value))} data-testid="input-edit-target" />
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
             <Button className="press w-full" disabled={!name.trim() || !Number.isInteger(target) || target < 1 || target > 100 || eDays.length === 0 || !eStart || !editPassageValid || update.isPending} onClick={() => save({ name: name.trim(), ...(passageChanged ? { surah: eSurah, startAyah: editStartAyah, endAyah: editEndAyah, targetUnit: eTargetUnit, ...(eTargetUnit === 'page' ? { startPage: eStartPage, endPage: eEndPage } : {}) } : {}), dailyTarget: target, startDate: eStart, studyDays: eDays, targetDate: eTargetDate || null }, 'Plan updated')} data-testid="button-save-plan">
              {update.isPending ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{plan.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the plan and its future study sessions. Ayahs already marked memorised, revision outcomes and notes, and existing assessor shares and recordings stay in your account. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Keep plan</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                remove.mutate({ id: plan.id }, {
                  onSuccess: () => {
                    invalidate();
                    setDeleteOpen(false);
                    toast({ title: 'Plan deleted', description: 'Your memorisation and review history were kept.' });
                    setLocation('/plans');
                  },
                  onError: (error) => toast({ title: 'Could not delete plan', description: errorMessage(error), variant: 'destructive' }),
                });
              }}
              data-testid="button-confirm-delete-plan"
            >
              {remove.isPending ? 'Deleting…' : 'Delete plan'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
