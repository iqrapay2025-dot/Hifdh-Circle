import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { useCreatePlan, useGetChapters, useGetLearning, useGetSurahPages } from '@workspace/api-client-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { DAY_SHORT, errorMessage, expectedFinish, fmtDay, safeTz, todayISO, useInvalidateLearning } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

export function DayPicker({ value, onChange, testPrefix = 'day' }: { value: number[]; onChange: (v: number[]) => void; testPrefix?: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {DAY_SHORT.map((d, i) => {
        const on = value.includes(i);
        return (
          <button
            type="button"
            key={d}
            onClick={() => onChange(on ? value.filter((x) => x !== i) : [...value, i].sort())}
            className={cn('press h-10 w-12 rounded-xl border text-sm font-semibold transition-colors', on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/40')}
            aria-pressed={on}
            data-testid={`toggle-${testPrefix}-${i}`}
          >
            {d}
          </button>
        );
      })}
    </div>
  );
}

export const selectClass = 'h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring';

export function PlanUnitPicker({ value, onChange, disabled = false }: { value: 'ayah' | 'page'; onChange: (value: 'ayah' | 'page') => void; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label>Plan by</Label>
      <div className="inline-flex rounded-xl bg-muted p-1" role="group" aria-label="Choose plan unit">
        {(['ayah', 'page'] as const).map((unit) => (
          <button
            key={unit}
            type="button"
            aria-pressed={value === unit}
            disabled={disabled}
            onClick={() => onChange(unit)}
            className={cn('rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50', value === unit ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
            data-testid={`button-plan-unit-${unit}`}
          >
            {unit === 'ayah' ? 'Ayahs' : 'Mushaf pages'}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PlanDialog({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const invalidate = useInvalidateLearning();
  const { data: chapters, isLoading: chLoading } = useGetChapters();
  const { data: learning, isLoading: learningLoading, isError: learningError } = useGetLearning();
  const create = useCreatePlan();
  const reset = () => { setName(''); setSurah(1); setTargetUnit('ayah'); setStartAyah(1); setEndAyah(7); setStartPage(0); setEndPage(0); setPageRangeSurah(null); setDailyTarget(3); setStartDate(todayISO(tz)); setTargetDate(''); };

  const [name, setName] = useState('');
  const [surah, setSurah] = useState(1);
  const [targetUnit, setTargetUnit] = useState<'ayah' | 'page'>('ayah');
  const [startAyah, setStartAyah] = useState(1);
  const [endAyah, setEndAyah] = useState(7);
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(1);
  const [pageRangeSurah, setPageRangeSurah] = useState<number | null>(null);
  const [dailyTarget, setDailyTarget] = useState(3);
  const tz = safeTz(learning?.profile.timezone);
  const [startDate, setStartDate] = useState(todayISO(tz));
  const [targetDate, setTargetDate] = useState('');
  const [studyDays, setStudyDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const chapter = useMemo(() => chapters?.find((c) => c.id === surah), [chapters, surah]);
  const max = chapter?.versesCount ?? 286;
  const pageQuery = useGetSurahPages({ surah }, { query: { enabled: open && targetUnit === 'page' } });
  const pageData = pageQuery.data?.surah === surah ? pageQuery.data : undefined;
  const selectedPages = pageData?.pages.filter((page) => page.page >= startPage && page.page <= endPage) ?? [];
  const pageRangeValid = !!pageData && Number.isInteger(startPage) && Number.isInteger(endPage) && selectedPages.length === endPage - startPage + 1 && selectedPages[0]?.page === startPage && selectedPages.at(-1)?.page === endPage;
  const planStartAyah = targetUnit === 'page' ? selectedPages[0]?.startAyah ?? 0 : startAyah;
  const planEndAyah = targetUnit === 'page' ? selectedPages.at(-1)?.endAyah ?? 0 : endAyah;
  const totalUnits = targetUnit === 'page' ? endPage - startPage + 1 : endAyah - startAyah + 1;

  useEffect(() => {
    if (open && learning?.profile.studyDays?.length) setStudyDays(learning.profile.studyDays);
  }, [open, learning?.profile.studyDays]);

  useEffect(() => {
    if (!open || targetUnit !== 'page' || pageData?.surah !== surah || !pageData.pages.length || pageRangeSurah === surah) return;
    setStartPage(pageData.pages[0].page);
    setEndPage(pageData.pages.at(-1)!.page);
    setPageRangeSurah(surah);
  }, [open, targetUnit, pageData, pageRangeSurah, surah]);

  const pickSurah = (id: number) => {
    setSurah(id);
    setStartPage(0);
    setEndPage(0);
    setPageRangeSurah(null);
    const c = chapters?.find((x) => x.id === id);
    setStartAyah(1);
    setEndAyah(c?.versesCount ?? 1);
    if (!name || chapters?.some((x) => x.name === name)) setName(c?.name ?? '');
  };

  const chooseUnit = (unit: 'ayah' | 'page') => {
    if (unit !== targetUnit) setDailyTarget(unit === 'page' ? 1 : 3);
    setTargetUnit(unit);
  };

  const days = Math.ceil(totalUnits / Math.max(1, dailyTarget));
  const finish = expectedFinish(startDate, days, studyDays);
  const misses = !!(targetDate && finish && finish > targetDate);
  const valid = (targetUnit === 'page' ? pageRangeValid : Number.isInteger(startAyah) && Number.isInteger(endAyah) && startAyah >= 1 && endAyah >= startAyah && endAyah <= max) && Number.isInteger(dailyTarget) && dailyTarget >= 1 && dailyTarget <= 100 && studyDays.length > 0;

  const submit = () => {
    create.mutate(
      { data: { ...(name.trim() ? { name: name.trim() } : {}), surah, startAyah: planStartAyah, endAyah: planEndAyah, targetUnit, ...(targetUnit === 'page' ? { startPage, endPage } : {}), dailyTarget, startDate, studyDays, targetDate: targetDate || null } },
      {
        onSuccess: (plan) => {
          invalidate();
          setOpen(false);
          reset();
          toast({ title: 'Plan created', description: `${plan.tasks.length} study sessions laid out.` });
          setLocation(`/plans/${plan.id}`);
        },
        onError: (e) => toast({ title: 'Could not create plan', description: errorMessage(e), variant: 'destructive' }),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-medium">A new hifdh plan</DialogTitle>
          <DialogDescription>Pick a passage and a pace you can keep. You can pause or adjust it later.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          <PlanUnitPicker value={targetUnit} onChange={chooseUnit} />
          <div className="space-y-1.5">
            <Label htmlFor="plan-surah">Surah</Label>
            <select id="plan-surah" className={selectClass} value={surah} onChange={(e) => pickSurah(Number(e.target.value))} disabled={chLoading} data-testid="select-plan-surah">
              {(chapters ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.id}. {c.name} ({c.versesCount} ayahs)</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-name">Plan name <span className="font-normal text-muted-foreground">(optional, defaults to the surah name)</span></Label>
            <Input id="plan-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Evenings with Al-Mulk" data-testid="input-plan-name" />
          </div>
          {targetUnit === 'page' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="plan-start-page">From page</Label>
                  <Input id="plan-start-page" type="number" inputMode="numeric" min={pageData?.pages[0]?.page ?? 1} max={pageData?.pages.at(-1)?.page ?? 604} value={startPage} onChange={(e) => setStartPage(Number(e.target.value))} disabled={!pageData} data-testid="input-plan-start-page" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="plan-end-page">To page</Label>
                  <Input id="plan-end-page" type="number" inputMode="numeric" min={startPage} max={pageData?.pages.at(-1)?.page ?? 604} value={endPage} onChange={(e) => setEndPage(Number(e.target.value))} disabled={!pageData} data-testid="input-plan-end-page" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="plan-daily-pages">Pages per session</Label>
                  <Input id="plan-daily-pages" type="number" min={1} max={100} value={dailyTarget} onChange={(e) => setDailyTarget(Number(e.target.value))} data-testid="input-plan-daily-pages" />
                </div>
              </div>
              {pageQuery.isLoading ? (
                <p className="text-xs text-muted-foreground" role="status">Loading verified Mushaf page boundaries…</p>
              ) : pageQuery.isError ? (
                <p className="text-xs text-destructive" role="alert">Page boundaries could not be loaded. Try again or choose Ayahs instead.</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Standard Madani Mushaf page numbers. Within this Surah, the selected pages cover {planStartAyah || '—'}–{planEndAyah || '—'} Ayahs. If a page crosses Surahs, only this Surah&rsquo;s Ayahs are included.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="plan-start">From ayah</Label>
                <Input id="plan-start" type="number" min={1} max={max} value={startAyah} onChange={(e) => setStartAyah(Number(e.target.value))} data-testid="input-plan-start" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-end">To ayah</Label>
                <Input id="plan-end" type="number" min={startAyah} max={max} value={endAyah} onChange={(e) => setEndAyah(Number(e.target.value))} data-testid="input-plan-end" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-daily">Ayahs per session</Label>
                <Input id="plan-daily" type="number" min={1} max={100} value={dailyTarget} onChange={(e) => setDailyTarget(Number(e.target.value))} data-testid="input-plan-daily" />
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="plan-date">Start date</Label>
              <Input id="plan-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} data-testid="input-plan-date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-target-date">Hope to finish by <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <div className="flex gap-1">
                <Input id="plan-target-date" type="date" min={startDate} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} data-testid="input-plan-target-date" />
                {targetDate && <button type="button" onClick={() => setTargetDate('')} className="rounded-md px-2 text-xs font-semibold text-muted-foreground hover:bg-muted" data-testid="button-clear-target-date">Clear</button>}
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Study days</Label>
            <DayPicker value={studyDays} onChange={setStudyDays} testPrefix="plan-day" />
          </div>
          <section className="space-y-3 rounded-2xl border border-card-border bg-secondary/40 p-4" aria-labelledby="plan-review-spacing-title" data-testid="plan-review-spacing">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 id="plan-review-spacing-title" className="font-medium">Review spacing</h3>
                <p className="mt-1 text-xs text-muted-foreground">Your account-wide schedule after a portion is marked memorised.</p>
              </div>
              <a href="/settings" target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary underline-offset-4 hover:underline" data-testid="link-plan-review-settings">Manage in Settings</a>
            </div>
            {learning?.profile.intervals?.length ? (
              <>
                <ol className="flex flex-wrap items-center gap-2" aria-label="Current review intervals">
                  {learning.profile.intervals.map((day, index) => (
                    <li key={`${day}-${index}`} className="rounded-full border border-card-border bg-card px-3 py-1.5 text-xs font-medium" data-testid={`plan-review-interval-${index}`}>
                      {day === 0 ? 'Same day' : `${day} ${day === 1 ? 'day' : 'days'}`}
                    </li>
                  ))}
                </ol>
                <p className="text-xs text-muted-foreground">Strong advances to the next step. Needs practice and Weak return sooner. Change this schedule in Settings; it applies to all your passages.</p>
              </>
            ) : learningLoading ? (
              <p className="text-sm text-muted-foreground" role="status">Loading your saved review spacing…</p>
            ) : learningError ? (
              <p className="text-sm text-destructive" role="alert">Your saved review spacing could not be loaded.</p>
            ) : (
              <p className="text-sm text-muted-foreground">No review spacing is saved yet. Set it in Settings before marking a passage memorised.</p>
            )}
          </section>
          <div className="rounded-xl bg-[hsl(var(--dawn-soft)/0.5)] px-4 py-3 text-sm">
              {valid ? (
              <div data-testid="text-plan-estimate">
                About <strong>{days}</strong> study session{days === 1 ? '' : 's'} for {totalUnits} {targetUnit === 'page' ? 'page' : 'ayah'}{totalUnits === 1 ? '' : targetUnit === 'page' ? 's' : 's'}, on {studyDays.length} day{studyDays.length === 1 ? '' : 's'} a week.
                {finish && <> At {dailyTarget} {targetUnit === 'page' ? 'pages' : 'ayahs'} per session, the last session falls on <strong>{fmtDay(finish, tz, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>.</>}
                {targetDate && finish && (misses
                  ? <p className="mt-1 font-semibold text-[hsl(var(--rose))]">That is after your target date. Increase {targetUnit === 'page' ? 'pages' : 'ayahs'} per session or add study days; the server will reject a deadline this pace cannot meet.</p>
                  : <p className="mt-1 font-semibold text-[hsl(var(--forest-2))]">On track for your target date.</p>)}
              </div>
              ) : (
                <span className="text-[hsl(var(--rose))]">
                  {targetUnit === 'page' ? 'Choose a valid page range within this Surah.' : `Choose a valid Ayah range from 1 to ${max}.`} Set 1–100 {targetUnit === 'page' ? 'pages' : 'ayahs'} per session and pick at least one study day.
                </span>
              )}
          </div>
          <Button className="press h-11 w-full" disabled={!valid || create.isPending} onClick={submit} data-testid="button-create-plan">
            {create.isPending ? 'Laying out your sessions...' : 'Create plan'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
