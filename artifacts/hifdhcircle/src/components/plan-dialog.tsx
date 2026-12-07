import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { useCreatePlan, useGetChapters, useGetLearning } from '@workspace/api-client-react';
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

export function PlanDialog({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const invalidate = useInvalidateLearning();
  const { data: chapters, isLoading: chLoading } = useGetChapters();
  const { data: learning } = useGetLearning();
  const create = useCreatePlan();
  const reset = () => { setName(''); setSurah(1); setStartAyah(1); setEndAyah(7); setDailyTarget(3); setStartDate(todayISO(tz)); setTargetDate(''); };

  const [name, setName] = useState('');
  const [surah, setSurah] = useState(1);
  const [startAyah, setStartAyah] = useState(1);
  const [endAyah, setEndAyah] = useState(7);
  const [dailyTarget, setDailyTarget] = useState(3);
  const tz = safeTz(learning?.profile.timezone);
  const [startDate, setStartDate] = useState(todayISO(tz));
  const [targetDate, setTargetDate] = useState('');
  const [studyDays, setStudyDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  const chapter = useMemo(() => chapters?.find((c) => c.id === surah), [chapters, surah]);
  const max = chapter?.versesCount ?? 286;

  useEffect(() => {
    if (open && learning?.profile.studyDays?.length) setStudyDays(learning.profile.studyDays);
  }, [open, learning?.profile.studyDays]);

  const pickSurah = (id: number) => {
    setSurah(id);
    const c = chapters?.find((x) => x.id === id);
    setStartAyah(1);
    setEndAyah(c?.versesCount ?? 1);
    if (!name || chapters?.some((x) => x.name === name)) setName(c?.name ?? '');
  };

  const days = Math.ceil((endAyah - startAyah + 1) / Math.max(1, dailyTarget));
  const finish = expectedFinish(startDate, days, studyDays);
  const misses = !!(targetDate && finish && finish > targetDate);
  const valid = startAyah >= 1 && endAyah >= startAyah && endAyah <= max && dailyTarget >= 1 && studyDays.length > 0;

  const submit = () => {
    create.mutate(
      { data: { ...(name.trim() ? { name: name.trim() } : {}), surah, startAyah, endAyah, dailyTarget, startDate, studyDays, targetDate: targetDate || null } },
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
              <Label htmlFor="plan-daily">Per session</Label>
              <Input id="plan-daily" type="number" min={1} max={100} value={dailyTarget} onChange={(e) => setDailyTarget(Number(e.target.value))} data-testid="input-plan-daily" />
            </div>
          </div>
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
          <div className="rounded-xl bg-[hsl(var(--dawn-soft)/0.5)] px-4 py-3 text-sm">
            {valid ? (
              <div data-testid="text-plan-estimate">
                About <strong>{days}</strong> study session{days === 1 ? '' : 's'} for {endAyah - startAyah + 1} ayahs, on {studyDays.length} day{studyDays.length === 1 ? '' : 's'} a week.
                {finish && <> At {dailyTarget} per session the last session falls on <strong>{fmtDay(finish, tz, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>.</>}
                {targetDate && finish && (misses
                  ? <p className="mt-1 font-semibold text-[hsl(var(--rose))]">That is after your target date. Increase ayahs per session or add study days; the server will reject a deadline this pace cannot meet.</p>
                  : <p className="mt-1 font-semibold text-[hsl(var(--forest-2))]">On track for your target date.</p>)}
              </div>
            ) : (
              <span className="text-[hsl(var(--rose))]">Check the range: it must sit within 1 and {max}, and pick at least one study day.</span>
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
