import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { CalendarDays, Check, ChevronRight, LockKeyhole, Plus, Printer, Send } from 'lucide-react';
import {
  getGetFeedbackSharesQueryKey,
  getGetNotificationsQueryKey,
  getGetWeeklyReviewQueryKey,
  getGetWeeklyReviewsQueryKey,
  useCreateWeeklyReview,
  useGetFeedbackShares,
  useGetWeeklyReview,
  useGetWeeklyReviews,
  usePublishWeeklyReview,
  useUpdateWeeklyReview,
  type FeedbackShare,
  type WeeklyReview,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel } from '@/components/brand';
import { errorMessage, rangeLabel, surahLabel, useChapterMap } from '@/lib/hifdh';
import { formatWeekEndLabel, isSevenDayInclusiveRange, localDateInputValue, weekEndDate } from '@/lib/weekly-review-dates';
import { useToast } from '@/hooks/use-toast';

type PassageDraft = { shareId: string; feedback: string };
type ReviewFormValues = { weekStart: string; summary: string };
const weekAgo = () => {
  const d = new Date();
  d.setDate(d.getDate() - 6);
  return localDateInputValue(d);
};

function PassageFeedback({ review, chapters }: { review: WeeklyReview; chapters: ReturnType<typeof useChapterMap> }) {
  return (
    <div className="mt-6 space-y-3">
      {review.passages.map((p) => (
        <article key={p.shareId} className="rounded-2xl border border-card-border bg-background/75 p-4" data-testid={`review-passage-${p.shareId}`}>
          <p className="font-display text-lg font-semibold">{surahLabel(chapters, p.surah)}</p>
          <p className="text-xs text-muted-foreground">{rangeLabel(p.startAyah, p.endAyah)}</p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{p.feedback}</p>
        </article>
      ))}
    </div>
  );
}

export default function WeeklyReviews() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const reviewId = params.get('id') ?? '';
  const queryClient = useQueryClient();
  const chapters = useChapterMap();
  const { toast } = useToast();
  const { data: shares, isLoading: sharesLoading, isError: sharesError, refetch: refetchShares } = useGetFeedbackShares({
    query: { queryKey: getGetFeedbackSharesQueryKey() },
  });
  const { data: reviews, isLoading, isError, refetch } = useGetWeeklyReviews({
    query: { queryKey: getGetWeeklyReviewsQueryKey(), refetchInterval: 30_000, refetchOnWindowFocus: true, staleTime: 0 },
  });
  const detail = useGetWeeklyReview(reviewId, {
    query: { enabled: !!reviewId, queryKey: getGetWeeklyReviewQueryKey(reviewId) },
  });
  const create = useCreateWeeklyReview();
  const update = useUpdateWeeklyReview();
  const publish = usePublishWeeklyReview();
  const form = useForm<ReviewFormValues>({
    defaultValues: { weekStart: weekAgo(), summary: '' },
  });

  const [creating, setCreating] = useState(false);
  const [relationshipKey, setRelationshipKey] = useState('');
  const weekStart = form.watch('weekStart');
  const weekEnd = weekEndDate(weekStart);
  const summary = form.watch('summary');
  const [passages, setPassages] = useState<PassageDraft[]>([]);
  const [successMessage, setSuccessMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [focusDraftAfterSave, setFocusDraftAfterSave] = useState(false);
  const draftPanelRef = useRef<HTMLElement | null>(null);
  const selectedReview = (reviews ?? []).find((r) => r.id === reviewId) ?? detail.data;
  const editing = creating && selectedReview?.status === 'draft';
  const relationships = useMemo(() => {
    const map = new Map<string, { learnerName: string; shares: FeedbackShare[] }>();
    (shares ?? []).filter((s) => !s.owner && s.accepted && !s.revoked && s.relationshipKey).forEach((s) => {
      const key = s.relationshipKey!;
      const group = map.get(key) ?? { learnerName: s.learnerName, shares: [] };
      group.shares.push(s);
      map.set(key, group);
    });
    return [...map.entries()];
  }, [shares]);

  const startDraft = () => {
    setCreating(true);
    setFocusDraftAfterSave(false);
    setLocation('/weekly-reviews');
    setRelationshipKey(relationships[0]?.[0] ?? '');
    form.reset({ weekStart: weekAgo(), summary: '' });
    setPassages([]);
    setSuccessMessage('');
    setSaveError('');
  };
  const openReview = (review: WeeklyReview) => {
    setCreating(false);
    setFocusDraftAfterSave(false);
    setSuccessMessage('');
    setSaveError('');
    setLocation(`/weekly-reviews?id=${encodeURIComponent(review.id)}`);
    if (review.status === 'draft') {
      form.reset({ weekStart: review.weekStart, summary: review.summary });
      setPassages(review.passages.map((p) => ({ shareId: p.shareId, feedback: p.feedback })));
    }
  };
  const editReview = (review: WeeklyReview) => {
    const selectedShareIds = new Set(review.passages.map((passage) => passage.shareId));
    const match = relationships.find(([, group]) =>
      group.learnerName === review.learnerName && group.shares.some((share) => selectedShareIds.has(share.id)),
    );
    const activeIds = new Set(match?.[1].shares.map((share) => share.id) ?? []);
    setRelationshipKey(match?.[0] ?? '');
    form.reset({ weekStart: review.weekStart, summary: review.summary });
    setPassages(review.passages.filter((passage) => activeIds.has(passage.shareId)).map((passage) => ({ shareId: passage.shareId, feedback: passage.feedback })));
    setSaveError('');
    setCreating(true);
  };
  const closeForm = () => { setCreating(false); setLocation('/weekly-reviews'); setSuccessMessage(''); setSaveError(''); setFocusDraftAfterSave(false); };
  const groupShares = relationships.find(([key]) => key === relationshipKey)?.[1].shares ?? [];
  const isLearnerFacing = selectedReview?.status === 'published';
  const isAssessorDraft = selectedReview?.status === 'draft';
  const canSave = !!relationshipKey && summary.trim().length >= 3 && passages.length > 0 &&
    passages.every((p) => p.feedback.trim().length >= 3) && isSevenDayInclusiveRange(weekStart, weekEnd);

  useEffect(() => {
    if (!focusDraftAfterSave || creating || selectedReview?.status !== 'draft') return;
    draftPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setFocusDraftAfterSave(false);
  }, [creating, focusDraftAfterSave, selectedReview?.id, selectedReview?.status]);

  const saveDraft = (values: ReviewFormValues) => {
    if (!canSave) return;
    setSuccessMessage('');
    setSaveError('');
    const payload = { weekStart: values.weekStart, weekEnd: weekEndDate(values.weekStart), summary: values.summary.trim(), passages: passages.map((p) => ({ shareId: p.shareId, feedback: p.feedback.trim() })) };
    if (editing && selectedReview) {
      update.mutate({ id: selectedReview.id, data: payload }, {
        onSuccess: async () => {
          await queryClient.invalidateQueries({ queryKey: getGetWeeklyReviewsQueryKey() });
          await queryClient.invalidateQueries({ queryKey: getGetWeeklyReviewQueryKey(selectedReview.id) });
          setCreating(false);
          setLocation(`/weekly-reviews?id=${encodeURIComponent(selectedReview.id)}`);
          setFocusDraftAfterSave(true);
          setSuccessMessage('Draft saved. It is still private until you publish it.');
          toast({ title: 'Draft saved', description: 'Your review remains private.' });
        },
        onError: (e) => {
          const message = errorMessage(e);
          setSaveError(message);
          toast({ title: 'Could not save draft', description: message, variant: 'destructive' });
        },
      });
    } else {
      create.mutate({ data: { relationshipKey, ...payload } }, {
        onSuccess: async (result) => {
          await queryClient.invalidateQueries({ queryKey: getGetWeeklyReviewsQueryKey() });
          setSuccessMessage('Draft saved. It is still private until you publish it.');
          setLocation(`/weekly-reviews?id=${encodeURIComponent(result.id)}`);
          setCreating(false);
          setFocusDraftAfterSave(true);
          toast({ title: 'Draft saved', description: 'Your review remains private.' });
        },
        onError: (e) => {
          const message = errorMessage(e);
          setSaveError(message);
          toast({ title: 'Could not save draft', description: message, variant: 'destructive' });
        },
      });
    }
  };
  const publishDraft = () => {
    if (!selectedReview) return;
    publish.mutate({ id: selectedReview.id }, {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: getGetWeeklyReviewsQueryKey() });
        await queryClient.invalidateQueries({ queryKey: getGetWeeklyReviewQueryKey(selectedReview.id) });
        await queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() });
        setSuccessMessage('Review published and shared with the learner.');
        toast({ title: 'Review published', description: 'The learner can now read this review.' });
      },
      onError: (e) => toast({ title: 'Could not publish review', description: errorMessage(e), variant: 'destructive' }),
    });
  };

  if (isLoading || sharesLoading) return <PageSkeleton />;
  if (isError || sharesError || !reviews || !shares) return <ErrorState onRetry={() => { void refetch(); void refetchShares(); }} />;
  if (reviewId && detail.isLoading && !selectedReview) return <PageSkeleton />;
  if (reviewId && (detail.isError || !selectedReview)) return <ErrorState onRetry={() => void detail.refetch()} />;

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="A quieter kind of check-in" title={<>Weekly reviews, <span className="text-[hsl(var(--forest-2))]">shared with care.</span></>}
        sub="A private note from an assessor, gathered around the passages you have chosen to share." />

      {successMessage && <div role="status" aria-live="polite" className="rounded-2xl border border-[hsl(var(--forest)/0.18)] bg-[hsl(var(--lime)/0.16)] px-4 py-3 text-sm" data-testid="status-weekly-review-success"><Check className="mr-2 inline h-4 w-4" />{successMessage}</div>}

      {selectedReview && !creating ? (
        <section ref={draftPanelRef} className="scroll-mt-6">
        <Panel className="rise print-report">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{selectedReview.status === 'draft' ? 'Private draft' : 'Published review'}</p>
              <h2 className="mt-1 font-display text-3xl font-semibold">{selectedReview.learnerName}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{selectedReview.reviewerName} · {selectedReview.weekStart} – {selectedReview.weekEnd}</p>
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              {isLearnerFacing && <Button type="button" variant="outline" onClick={() => window.print()} data-testid="button-print-weekly-review"><Printer className="mr-2 h-4 w-4" />Print / save PDF</Button>}
              {isAssessorDraft && <Button type="button" variant="outline" onClick={() => editReview(selectedReview)} data-testid="button-edit-weekly-review">Edit draft</Button>}
              {isAssessorDraft && <Button type="button" onClick={publishDraft} disabled={publish.isPending} data-testid="button-publish-weekly-review"><Send className="mr-2 h-4 w-4" />{publish.isPending ? 'Publishing…' : 'Publish review'}</Button>}
              <Button type="button" variant="ghost" onClick={closeForm} data-testid="button-back-weekly-reviews">Back to reviews</Button>
            </div>
          </div>
          <div className="mt-6 rounded-2xl bg-[hsl(var(--lime)/0.12)] p-5">
            <h3 className="font-display text-xl font-semibold">This week</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed" data-testid={`text-review-summary-${selectedReview.id}`}>{selectedReview.summary}</p>
          </div>
          <PassageFeedback review={selectedReview} chapters={chapters} />
          <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground print:hidden"><LockKeyhole className="h-3.5 w-3.5" />Only this review and its selected passage feedback are included when printed.</p>
        </Panel>
        </section>
      ) : (creating || editing) ? (
        <Panel className="rise">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Assessor workspace</p><h2 className="mt-1 font-display text-2xl font-semibold">{editing ? 'Edit private draft' : 'Start a weekly review'}</h2></div>
            <Button variant="ghost" type="button" onClick={closeForm} data-testid="button-cancel-weekly-review">Cancel</Button>
          </div>
          {relationships.length === 0 ? <EmptyState title="No active shared passages yet" body="Accepted passage shares appear here. A review can only include passages shared with you by one learner." /> : (
            <Form {...form}>
            <form onSubmit={form.handleSubmit(saveDraft)} className="space-y-5">
              {!editing && <div className="space-y-1.5"><Label htmlFor="review-relationship">Learner relationship</Label>
                <select id="review-relationship" value={relationshipKey} onChange={(e) => { setRelationshipKey(e.target.value); setPassages([]); }} className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" data-testid="select-review-relationship">
                  {relationships.map(([key, group]) => <option key={key} value={key}>{group.learnerName} · {group.shares.length} active passage{group.shares.length === 1 ? '' : 's'}</option>)}
                </select>
              </div>}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="review-week-start">Week begins</Label><Input id="review-week-start" type="date" required {...form.register('weekStart')} data-testid="input-review-week-start" /></div>
                <p className="flex min-h-11 items-center text-sm font-medium text-foreground" aria-live="polite" data-testid="text-review-week-end">{formatWeekEndLabel(weekEnd)}</p>
              </div>
              <p className={`text-xs ${isSevenDayInclusiveRange(weekStart, weekEnd) ? 'text-muted-foreground' : 'text-[hsl(var(--rose))]'}`} role="status" data-testid="text-review-date-range">{isSevenDayInclusiveRange(weekStart, weekEnd) ? 'Seven days, inclusive.' : 'Choose a seven-day inclusive range.'}</p>
              <fieldset className="space-y-3">
                <legend className="font-display text-lg font-semibold">Passages for this review</legend>
                {groupShares.map((share) => {
                  const current = passages.find((p) => p.shareId === share.id);
                  return <div key={share.id} className="rounded-2xl border border-card-border bg-background/55 p-4" data-testid={`review-share-option-${share.id}`}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={!!current} onChange={(e) => setPassages((prev) => e.target.checked ? [...prev, { shareId: share.id, feedback: '' }] : prev.filter((p) => p.shareId !== share.id))} className="mt-1 h-4 w-4 accent-[hsl(var(--forest))]" data-testid={`checkbox-review-share-${share.id}`} />
                      <span><span className="block font-semibold">{surahLabel(chapters, share.surah)} <span className="font-normal text-muted-foreground">{rangeLabel(share.startAyah, share.endAyah)}</span></span><span className="text-xs text-muted-foreground">Active shared passage</span></span>
                    </label>
                    {current && <div className="mt-3 space-y-1.5"><Label htmlFor={`review-feedback-${share.id}`}>Assessor feedback</Label><Textarea id={`review-feedback-${share.id}`} maxLength={2000} required value={current.feedback} onChange={(e) => setPassages((prev) => prev.map((p) => p.shareId === share.id ? { ...p, feedback: e.target.value } : p))} placeholder="Write feedback for this passage" data-testid={`input-review-feedback-${share.id}`} /></div>}
                  </div>;
                })}
                {groupShares.length === 0 && <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">No active passages are available for this relationship.</p>}
              </fieldset>
              <div className="space-y-1.5"><Label htmlFor="review-summary">Weekly summary</Label><Textarea id="review-summary" maxLength={4000} required {...form.register('summary')} placeholder="A considered note on this week’s work" className="min-h-32" data-testid="input-review-summary" /><p className="text-right font-mono text-[11px] text-muted-foreground">{summary.length}/4000</p></div>
              <div className="rounded-2xl border border-dashed border-[hsl(var(--forest)/0.24)] bg-[hsl(var(--lime)/0.1)] p-4 text-sm text-muted-foreground"><LockKeyhole className="mr-2 inline h-4 w-4 text-primary" />This draft is private to you until you publish it. It includes only the passages selected above.</div>
              {saveError && <p role="alert" aria-live="assertive" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="text-weekly-review-save-error">{saveError}</p>}
              <div className="flex flex-col items-end gap-2">
                <Button type="submit" variant="outline" disabled={!canSave || create.isPending || update.isPending} data-testid="button-save-weekly-review">{create.isPending || update.isPending ? 'Saving…' : 'Save private draft'}</Button>
                <p className="text-right text-xs text-muted-foreground">After saving, open the draft to publish it.</p>
              </div>
            </form>
            </Form>
          )}
        </Panel>
      ) : (
        <>
      <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Your shared space</p><h2 className="mt-1 font-display text-2xl font-semibold">Review archive</h2></div>
            {relationships.length > 0 && <Button type="button" onClick={startDraft} data-testid="button-new-weekly-review"><Plus className="mr-2 h-4 w-4" />New review</Button>}
          </div>
          {reviews.length === 0 ? <EmptyState title="No weekly reviews yet" body={relationships.length > 0 ? "Create a private draft from one learner’s active shared passages, then publish it when it is ready." : "Published reviews from your assessor will appear here. Drafts stay private until they are published."} /> : (
            <div className="space-y-3">
              {reviews.map((review) => <button key={review.id} type="button" onClick={() => openReview(review)} className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-card-border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md" data-testid={`button-open-review-${review.id}`}>
                <span className="min-w-0"><span className="flex flex-wrap items-center gap-2"><span className="font-display text-xl font-semibold">{review.learnerName}</span><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${review.status === 'published' ? 'bg-[hsl(var(--lime)/0.3)] text-[hsl(var(--forest))]' : 'bg-muted text-muted-foreground'}`} data-testid={`status-review-${review.id}`}>{review.status === 'published' ? 'Published' : 'Private draft'}</span></span>
                  <span className="mt-1 block text-sm text-muted-foreground">{review.weekStart} – {review.weekEnd} · {review.passages.length} passage{review.passages.length === 1 ? '' : 's'}</span>
                  <span className="mt-2 block truncate text-sm text-muted-foreground">{review.summary}</span>
                </span><ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </button>)}
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays className="h-4 w-4" />Reviews cover one seven-day inclusive period.</div>
        </>
      )}
      <style>{`@media print { body * { visibility: hidden !important; } .print-report, .print-report * { visibility: visible !important; } .print-report { position: absolute !important; inset: 0 !important; width: 100% !important; border: 0 !important; box-shadow: none !important; background: white !important; color: #18372b !important; } }`}</style>
    </div>
  );
}
