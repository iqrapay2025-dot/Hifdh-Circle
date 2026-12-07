import { useState } from 'react';
import { Link } from 'wouter';
import { BookOpen, ChevronDown, MessageSquareText } from 'lucide-react';
import { useReviewRevision, type Revision } from '@workspace/api-client-react';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { OUTCOME_META, errorMessage, feedbackHref, fmtDay, isOverdue, useTimezone, rangeLabel, readerHref, surahLabel, useChapterMap, useInvalidateLearning } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

type Outcome = 'strong' | 'needs_practice' | 'weak';

export function ReviewCard({ revision, compact }: { revision: Revision; compact?: boolean }) {
  const chapters = useChapterMap();
  const review = useReviewRevision();
  const invalidate = useInvalidateLearning();
  const { toast } = useToast();
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [chosen, setChosen] = useState<Outcome | null>(null);

  const tz = useTimezone();
  const overdue = isOverdue(revision.dueAt, tz);
  const high = revision.priority === 'high' || revision.lastOutcome === 'weak';

  const submit = (outcome: Outcome) => {
    setChosen(outcome);
    review.mutate(
      { id: revision.id, data: note.trim() ? { outcome, note: note.trim(), expectedDueAt: revision.dueAt } : { outcome, expectedDueAt: revision.dueAt } },
      {
        onSuccess: (r) => {
          invalidate();
          toast({ title: `Marked ${OUTCOME_META[outcome].label.toLowerCase()}`, description: `Next revision ${fmtDay(r.dueAt, tz, { weekday: 'short', day: 'numeric', month: 'short' })}.` });
        },
        onError: (e) => {
          setChosen(null);
          toast({ title: 'Review not saved', description: errorMessage(e), variant: 'destructive' });
        },
      },
    );
  };

  return (
    <article className={cn('lift relative overflow-hidden rounded-2xl border bg-card p-5', high ? 'border-[hsl(var(--rose)/0.35)]' : 'border-card-border', review.isSuccess && 'opacity-60')} data-testid={`card-revision-${revision.id}`}>
      {high && <span className="absolute inset-y-0 left-0 w-1 bg-[hsl(var(--rose))]" />}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-xl font-medium">{surahLabel(chapters, revision.surah)}</p>
          <p className="font-mono text-xs text-muted-foreground">{rangeLabel(revision.startAyah, revision.endAyah)} · cycle {revision.cycle}</p>
        </div>
        <div className="flex items-center gap-2">
          {high && <span className="rounded-full bg-[hsl(var(--rose)/0.12)] px-2 py-0.5 text-[11px] font-semibold text-[hsl(var(--rose))]">Priority</span>}
          {revision.lastOutcome && OUTCOME_META[revision.lastOutcome] && (
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', OUTCOME_META[revision.lastOutcome].tone)}>last: {OUTCOME_META[revision.lastOutcome].label.toLowerCase()}</span>
          )}
          <span className={cn('font-mono text-[11px]', overdue ? 'text-[hsl(var(--rose))]' : 'text-muted-foreground')}>{overdue ? 'overdue · ' : ''}{fmtDay(revision.dueAt, tz)}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link href={readerHref(revision.surah, revision.startAyah, revision.endAyah)} className="press inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted" data-testid={`link-read-revision-${revision.id}`}>
          <BookOpen className="h-3.5 w-3.5" /> Open in reader
        </Link>
        <Link href={feedbackHref(revision.id)} className="press inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted" data-testid={`link-feedback-revision-${revision.id}`}>
          <MessageSquareText className="h-3.5 w-3.5" /> Ask for feedback
        </Link>
        {!compact && (
          <button type="button" onClick={() => setShowNote((s) => !s)} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground" data-testid={`button-toggle-note-${revision.id}`}>
            Add a note <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', showNote && 'rotate-180')} />
          </button>
        )}
      </div>
      {showNote && (
        <Textarea className="mt-3 animate-in fade-in slide-in-from-top-1" maxLength={1000} placeholder="Where did you hesitate? Anything to remember next time." value={note} onChange={(e) => setNote(e.target.value)} data-testid={`input-note-${revision.id}`} />
      )}

      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">How did the recitation go?</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {(['strong', 'needs_practice', 'weak'] as Outcome[]).map((o) => (
          <button
            key={o}
            type="button"
            disabled={review.isPending || review.isSuccess}
            onClick={() => submit(o)}
            title={OUTCOME_META[o].hint}
            className={cn('press flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed',
              chosen === o ? OUTCOME_META[o].tone + ' border-transparent' : 'border-border hover:bg-muted')}
            data-testid={`button-outcome-${o}-${revision.id}`}
          >
            <span className={cn('h-2 w-2 rounded-full', OUTCOME_META[o].dot, chosen === o && 'pop')} />
            {chosen === o && review.isPending ? 'Saving' : OUTCOME_META[o].label}
          </button>
        ))}
      </div>
    </article>
  );
}
