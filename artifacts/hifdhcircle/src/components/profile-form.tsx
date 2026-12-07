import { useEffect, useMemo, useRef, useState } from 'react';
import { useUser } from '@clerk/react';
import { useGetLearning, useUpdateProfile } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DayPicker, selectClass } from '@/components/plan-dialog';
import { useToast } from '@/hooks/use-toast';
import { DEFAULT_INTERVALS, errorMessage, useInvalidateLearning } from '@/lib/hifdh';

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
  const [intervals, setIntervals] = useState<string>(DEFAULT_INTERVALS.join(', '));
  const init = useRef(false);

  useEffect(() => {
    if (!data || init.current) return;
    init.current = true;
    const p = data.profile;
    setDisplayName(p.displayName || user?.firstName || '');
    setTimezone(p.timezone || browserTz);
    if (p.studyDays?.length) setStudyDays(p.studyDays);
    if (p.intervals?.length) setIntervals(p.intervals.join(', '));
  }, [data, user?.firstName, browserTz]);

  const parsed = intervals.split(/[,\s]+/).filter(Boolean).map(Number);
  const intervalsValid = parsed.length >= 2 && parsed.every((n) => Number.isInteger(n) && n >= 0 && n <= 365);
  const valid = displayName.trim().length > 0 && displayName.length <= 60 && studyDays.length > 0 && intervalsValid;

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
      <div className="space-y-1.5"><Label htmlFor="p-int">Review intervals (days)</Label>
        <Input id="p-int" value={intervals} onChange={(e) => setIntervals(e.target.value)} className="font-mono" data-testid="input-intervals" />
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {intervalsValid && parsed.map((n, i) => <span key={i} className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs">{n === 0 ? 'same day' : `+${n}d`}</span>)}
          <button type="button" className="ml-1 text-xs font-semibold text-primary hover:underline" onClick={() => setIntervals(DEFAULT_INTERVALS.join(', '))} data-testid="button-reset-intervals">Reset to default</button>
        </div>
        <p className="text-xs text-muted-foreground">{intervalsValid ? 'A strong review moves a passage to the next step. This is a study aid you can tune, not religious guidance; follow your teacher where they advise otherwise.' : 'Enter at least two whole numbers between 0 and 365, separated by commas.'}</p></div>
      <Button className="press h-11 w-full sm:w-auto sm:px-8" disabled={!valid || update.isPending}
        onClick={() => update.mutate({ data: { displayName: displayName.trim(), timezone, studyDays, intervals: parsed } }, {
          onSuccess: () => { invalidate(); toast({ title: 'Saved' }); onSaved?.(); },
          onError: (e) => toast({ title: 'Could not save', description: errorMessage(e), variant: 'destructive' }),
        })} data-testid="button-save-profile">{update.isPending ? 'Saving...' : submitLabel}</Button>
    </div>
  );
}
