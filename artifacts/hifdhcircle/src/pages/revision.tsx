import { Link } from 'wouter';
import { MessageSquareText, RefreshCcw } from 'lucide-react';
import { useGetLearning } from '@workspace/api-client-react';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle } from '@/components/brand';
import { ReviewCard } from '@/components/review-card';
import { RuleNote, WatchList } from '@/components/watch-list';
import { OUTCOME_META, feedbackHref, fmtDay, isDue, safeTz, rangeLabel, surahLabel, useChapterMap } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

export default function Revision() {
  const { data, isLoading, isError, refetch } = useGetLearning();
  const chapters = useChapterMap();
  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const tz = safeTz(data.profile.timezone);
  const rank = (p: string, o: string) => (p === 'high' || o === 'weak' ? 0 : o === 'needs_practice' ? 1 : 2);
  const due = data.revisions.filter((r) => isDue(r.dueAt, tz)).sort((a, b) => rank(a.priority, a.lastOutcome) - rank(b.priority, b.lastOutcome) || +new Date(a.dueAt) - +new Date(b.dueAt));
  const upcoming = data.revisions.filter((r) => !isDue(r.dueAt, tz)).sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt));

  return (
    <div>
      <PageHeader eyebrow="Revision" title={due.length ? <>{due.length} passage{due.length === 1 ? '' : 's'} waiting.</> : 'All caught up.'} sub="Recite from memory first, then check in the reader. Rate honestly: weak passages come back tomorrow at the front." />
      {data.revisions.length === 0 ? (
        <EmptyState icon={<RefreshCcw className="h-5 w-5" />} title="Nothing to revise yet" body="When you mark a portion memorised from a plan, it joins this queue the same day." action={<Link href="/plans" className="press rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground" data-testid="link-go-plans">Go to plans</Link>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {due.length === 0 ? (
              <Panel><p className="font-display text-xl">Nothing due today.</p><p className="mt-1 text-sm text-muted-foreground">Come back when the next passage is scheduled.</p></Panel>
            ) : due.map((r) => <ReviewCard key={r.id} revision={r} />)}
          </div>
          <aside className="space-y-6">
            <Panel className="bg-sidebar text-sidebar-foreground">
              <p className="font-mono text-[11px] uppercase tracking-wider text-sidebar-primary">Teacher feedback</p>
              <p className="mt-2 text-sm text-sidebar-foreground/80">Share one memorised passage with someone you trust and receive written comments. Only that range is shared.</p>
              <Link href={feedbackHref()} className="press mt-4 inline-flex items-center gap-1.5 rounded-full bg-sidebar-primary px-4 py-2 text-sm font-semibold text-sidebar-primary-foreground" data-testid="link-revision-feedback"><MessageSquareText className="h-4 w-4" /> Open feedback</Link>
            </Panel>
            <Panel>
              <PanelTitle>Watch closely</PanelTitle>
              <WatchList revisions={data.revisions} tz={tz} />
              {!data.revisions.some((r) => !isDue(r.dueAt, tz) && (r.lastOutcome === 'weak' || r.lastOutcome === 'needs_practice' || r.priority === 'high')) && <p className="text-sm text-muted-foreground">No weak or needs-practice passages waiting.</p>}
              <div className="mt-4"><RuleNote intervals={data.profile.intervals} /></div>
            </Panel>
            <Panel>
              <PanelTitle>Coming up</PanelTitle>
              {upcoming.length === 0 ? <p className="text-sm text-muted-foreground">Nothing else scheduled.</p> : (
                <ul className="space-y-2">
                  {upcoming.slice(0, 12).map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
                      <span>{surahLabel(chapters, r.surah)} <span className="text-muted-foreground">{r.startAyah}–{r.endAyah}</span>{OUTCOME_META[r.lastOutcome] && <span className={cn('ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold', OUTCOME_META[r.lastOutcome].tone)}>last: {OUTCOME_META[r.lastOutcome].label.toLowerCase()}</span>}</span>
                      <span className="font-mono text-xs text-muted-foreground">{fmtDay(r.dueAt, tz)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel>
              <PanelTitle>Recent reviews</PanelTitle>
              {data.reviews.length === 0 ? <p className="text-sm text-muted-foreground">No reviews recorded yet.</p> : (
                <ul className="space-y-2.5">
                  {data.reviews.slice(0, 10).map((rv) => (
                    <li key={rv.id} className="text-sm" data-testid={`row-review-${rv.id}`}>
                      <div className="flex items-center gap-3">
                        <span className={cn('h-2 w-2 shrink-0 rounded-full', OUTCOME_META[rv.outcome]?.dot ?? 'bg-muted')} />
                        <span className="flex-1">{surahLabel(chapters, rv.surah)} · {rangeLabel(rv.startAyah, rv.endAyah)}</span>
                        <span className="font-mono text-[11px] text-muted-foreground">{fmtDay(rv.completedAt, tz)}</span>
                      </div>
                      {rv.note && <p className="ml-5 mt-1 rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground"><span className="mr-1 font-mono text-[10px] uppercase tracking-wider">Private note</span>{rv.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </aside>
        </div>
      )}
    </div>
  );
}
