import { useEffect, useMemo, useRef, useState } from 'react';
import { useUser } from '@clerk/react';
import { useGetLearning, useUpdateProfile } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DayPicker, selectClass } from '@/components/plan-dialog';
import { useToast } from '@/hooks/use-toast';
import { DEFAULT_INTERVALS, errorMessage, useInvalidateLearning } from '@/lib/hifdh';
import { MAX_REVIEW_INTERVAL_DAYS, parseReviewIntervalText } from '@workspace/api-zod';

const REVIEW_INTERVAL_PRESETS = [
  { id: 'steady', label: 'Steady', detail: '1, 3, 7, 14, 30 days', intervals: [0, 1, 3, 7, 14, 30] },
  { id: 'closer', label: 'Closer together', detail: '1, 2, 4, 7, 14 days', intervals: [0, 1, 2, 4, 7, 14] },
  { id: 'wider', label: 'Wider spacing', detail: '3, 7, 14, 30, 60 days', intervals: [0, 3, 7, 14, 30, 60] },
] as const;

function zones(): string[] {
  const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
  return intl.supportedValuesOf?.('timeZone') ?? ['UTC'];
}

export function ProfileForm({ onSaved, submitLabel = 'Save settings' }: { onSaved?: () => void; submitLabel?: string }) {
  const { data } = useGetLearning();
  const { user } = useUser();
  const update = useUpdateProfile();
  const invalidate = useInvalidateLearning();
  const { toast } = useToast();
  const tzList = useMemo(zones, []);
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const [displayName, setDisplayName] = useState('');
  const [timezone, setTimezone] = useState(browserTz);
  const [studyDays, setStudyDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [intervalSteps, setIntervalSteps] = useState<string[]>(DEFAULT_INTERVALS.slice(1).map(String));
  const [intervalsTouched, setIntervalsTouched] = useState(false);
  const init = useRef(false);

  useEffect(() => {
    if (!data || init.current) return;
    init.current = true;
    const p = data.profile;
    setDisplayName(p.displayName || user?.firstName || '');
    setTimezone(p.timezone || browserTz);
    if (p.studyDays?.length) setStudyDays(p.studyDays);
    if (p.intervals?.length) setIntervalSteps(p.intervals.filter((day) => day > 0).map(String));
  }, [data, user?.firstName, browserTz]);

  const hasBlankInterval = intervalSteps.some((step) => !step.trim());
  const intervalResult = hasBlankInterval
    ? { valid: false as const, error: 'Enter a whole number of days for every review step.' }
    : parseReviewIntervalText(`0${intervalSteps.length ? `, ${intervalSteps.join(', ')}` : ''}`);
  const intervalsValid = intervalResult.valid;
  const parsed = intervalResult.valid ? intervalResult.intervals : [];
  const intervalError = intervalsTouched && !intervalResult.valid ? intervalResult.error : '';
  const valid = displayName.trim().length > 0 && displayName.length <= 60 && studyDays.length > 0 && intervalsValid;
  const selectedPreset = intervalsValid
    ? REVIEW_INTERVAL_PRESETS.find((preset) => preset.intervals.join(',') === parsed.join(','))
    : undefined;

  const saveProfile = () => {
    if (!intervalResult.valid) {
      setIntervalsTouched(true);
      return;
    }
    update.mutate({ data: { displayName: displayName.trim(), timezone, studyDays, intervals: intervalResult.intervals } }, {
      onSuccess: () => { invalidate(); toast({ title: 'Saved' }); onSaved?.(); },
      onError: (e) => toast({ title: 'Could not save', description: errorMessage(e), variant: 'destructive' }),
    });
  };

  const applyPreset = (intervals: readonly number[]) => {
    setIntervalSteps(intervals.slice(1).map(String));
    setIntervalsTouched(false);
  };

  const addIntervalStep = () => {
    if (intervalSteps.length >= 12 || (parsed.at(-1) ?? 0) >= MAX_REVIEW_INTERVAL_DAYS) return;
    setIntervalSteps((current) => [...current, '']);
    setIntervalsTouched(true);
  };

  const removeIntervalStep = (index: number) => {
    setIntervalSteps((current) => current.filter((_, currentIndex) => currentIndex !== index));
    setIntervalsTouched(true);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5"><Label htmlFor="p-name">Display name</Label>
        <Input id="p-name" maxLength={60} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="What your circles will see" data-testid="input-display-name" /></div>
      <div className="space-y-1.5"><Label htmlFor="p-tz">Timezone</Label>
        <select id="p-tz" className={selectClass} value={timezone} onChange={(e) => setTimezone(e.target.value)} data-testid="select-timezone">
          {(tzList.includes(timezone) ? tzList : [timezone, ...tzList]).map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">Decides when your day begins for tasks and revisions.</p></div>
      <div className="space-y-1.5"><Label>Usual study days</Label><DayPicker value={studyDays} onChange={setStudyDays} testPrefix="profile-day" />
        <p className="text-xs text-muted-foreground">Used as the default for new plans.</p></div>
      <fieldset className="space-y-3 rounded-2xl border border-card-border bg-card p-4" data-testid="review-interval-settings">
        <legend className="px-1 font-medium">Review spacing</legend>
        <p id="p-int-hint" className="text-sm text-muted-foreground">After a Strong review, move to the next step after the number of days you set. Same-day review is always included.</p>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Example presets</p>
          <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Review interval examples">
            {REVIEW_INTERVAL_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                type="button"
                variant={selectedPreset?.id === preset.id ? 'default' : 'outline'}
                className="h-auto min-h-14 flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left"
                aria-pressed={selectedPreset?.id === preset.id}
                onClick={() => applyPreset(preset.intervals)}
                data-testid={`button-review-preset-${preset.id}`}
              >
                <span>{preset.label}{preset.intervals.join(',') === DEFAULT_INTERVALS.join(',') ? ' · default' : ''}</span>
                <span className="text-xs font-normal opacity-80">{preset.detail}</span>
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your review steps</p>
            <span className="text-xs text-muted-foreground">days after the previous review</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2 text-sm">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">0</span>
            <span>Same day</span>
            <span className="text-xs text-muted-foreground">(always included)</span>
          </div>
          {intervalSteps.map((step, index) => (
            <div key={index} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-xl border border-card-border p-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-secondary font-mono text-xs">{index + 1}</span>
              <div className="flex min-w-0 items-center gap-2">
                <Label htmlFor={`p-int-${index}`} className="sr-only">Review step {index + 1}, days after previous review</Label>
                <Input
                  id={`p-int-${index}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_REVIEW_INTERVAL_DAYS}
                  step={1}
                  value={step}
                  onChange={(event) => setIntervalSteps((current) => current.map((value, currentIndex) => currentIndex === index ? event.target.value : value))}
                  className="h-10 max-w-28 font-mono"
                  aria-invalid={Boolean(intervalError)}
                  aria-describedby={intervalError ? 'p-int-error' : 'p-int-hint'}
                  data-testid={index === 0 ? 'input-intervals' : `input-intervals-${index + 1}`}
                />
                <span className="text-sm text-muted-foreground">{Number(step) === 1 ? 'day later' : 'days later'}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Remove review step ${index + 1}`}
                disabled={intervalSteps.length <= 1}
                onClick={() => removeIntervalStep(index)}
                data-testid={`button-remove-interval-${index + 1}`}
              >Remove</Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" disabled={intervalSteps.length >= 12 || (parsed.at(-1) ?? 0) >= MAX_REVIEW_INTERVAL_DAYS} onClick={addIntervalStep} data-testid="button-add-review-step">Add review step</Button>
          {intervalError && <p id="p-int-error" className="text-xs font-medium text-[hsl(var(--rose))]" role="alert">{intervalError}</p>}
          <Button type="button" variant="ghost" size="sm" className="px-0 text-xs" onClick={() => applyPreset(DEFAULT_INTERVALS)} data-testid="button-reset-intervals">Use default spacing</Button>
        </div>
        <p className="text-xs text-muted-foreground">These are adjustable study aids, not religious guidance or a measure of memory. Follow your teacher’s guidance where they advise otherwise.</p>
      </fieldset>
      <Button className="press h-11 w-full sm:w-auto sm:px-8" disabled={!valid || update.isPending}
        onClick={saveProfile} data-testid="button-save-profile">{update.isPending ? 'Saving...' : submitLabel}</Button>
    </div>
  );
}
