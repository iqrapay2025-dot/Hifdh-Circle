import { Link } from 'wouter';
import { AlertTriangle } from 'lucide-react';
import type { Revision } from '@workspace/api-client-react';
import { OUTCOME_META, fmtDay, isDue, isOverdue, rangeLabel, readerHref, surahLabel, useChapterMap } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

/** Weak / needs-practice / high-priority passages that are NOT due yet stay visible with their real next date. */
export function WatchList({ revisions, tz }: { revisions: Revision[]; tz: string }) {
  const chapters = useChapterMap();
  const items = revisions
    .filter((r) => !isDue(r.dueAt, tz) && (r.lastOutcome === 'weak' || r.lastOutcome === 'needs_practice' || r.priority === 'high'))
    .sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt));
  if (items.length === 0) return null;
  return (
    <ul className="space-y-2" data-testid="list-watch">
      {items.map((r) => {
        const meta = OUTCOME_META[r.lastOutcome];
        const weak = r.lastOutcome === 'weak' || r.priority === 'high';
        return (
          <li key={r.id}>
            <Link href={readerHref(r.surah, r.startAyah, r.endAyah)} className={cn('flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm hover:bg-muted', weak ? 'border-[hsl(var(--rose)/0.35)] bg-[hsl(var(--rose)/0.05)]' : 'border-border')} data-testid={`row-watch-${r.id}`}>
              {weak ? <AlertTriangle className="h-4 w-4 shrink-0 text-[hsl(var(--rose))]" /> : <span className={cn('h-2 w-2 shrink-0 rounded-full', meta?.dot)} />}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{surahLabel(chapters, r.surah)} <span className="font-normal text-muted-foreground">{rangeLabel(r.startAyah, r.endAyah)}</span></span>
                <span className="block text-xs text-muted-foreground">last: {meta?.label.toLowerCase() ?? r.lastOutcome}{weak ? ' · priority' : ''}</span>
              </span>
              <span className="shrink-0 text-right font-mono text-[11px] text-muted-foreground">next<br />{fmtDay(r.dueAt, tz, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function RuleNote({ intervals }: { intervals: number[] }) {
  return (
    <div className="rounded-xl bg-muted/70 p-3 text-xs leading-relaxed text-muted-foreground" data-testid="text-revision-rule">
      <p className="font-semibold text-foreground">How the next date is chosen</p>
      <p className="mt-1">Strong moves to the next interval in your settings ({intervals.map((d) => (d === 0 ? 'same day' : `${d}d`)).join(', ')}). Needs practice and weak return the next day; weak goes to the front. Ratings are your own self-assessment.</p>
    </div>
  );
}

export function overdueCount(revisions: Revision[], tz: string) {
  return revisions.filter((r) => isOverdue(r.dueAt, tz)).length;
}
