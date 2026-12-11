import { useEffect, useMemo, useState } from 'react';
import { Link, useSearch } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Check, Clock3, Users, X, BookOpen, Plus, ShieldCheck } from 'lucide-react';
import {
  getGetFeedbackSharesQueryKey,
  getGetLearningQueryKey,
  getGetNotificationsQueryKey,
  getGetReviewSessionsQueryKey,
  useCancelReviewSession,
  useCreateReviewSession,
  useGetFeedbackShares,
  useGetLearning,
  useGetReviewSessions,
  useRespondToReviewSession,
  type ReviewSession,
  type ReviewSessionInput,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel } from '@/components/brand';
import { useToast } from '@/hooks/use-toast';
import { errorMessage, fmtInstant, rangeLabel, safeTz, surahLabel, useChapterMap } from '@/lib/hifdh';
import { formatDateTimeLocal, initialSessionWindow, zonedLocalDateTime } from '@/lib/session-time';
import { cn } from '@/lib/utils';

function statusStyle(status: ReviewSession['status']) {
  if (status === 'confirmed') return 'bg-[hsl(var(--lime)/0.38)] text-[hsl(var(--forest))]';
  if (status === 'pending') return 'bg-[hsl(var(--dawn)/0.2)] text-[hsl(var(--forest-2))]';
  if (status === 'declined') return 'bg-[hsl(var(--rose)/0.11)] text-[hsl(var(--rose))]';
  return 'bg-muted text-muted-foreground';
}

function SessionCard({ session, onRespond, onCancel }: {
  session: ReviewSession; onRespond: (id: string, response: 'confirmed' | 'declined') => void; onCancel: (s: ReviewSession) => void;
}) {
  const chapters = useChapterMap();
  const current = session.participants.find((p) => p.isCurrentUser);
  const isPast = session.status === 'past' || new Date(session.endsAt).getTime() < Date.now();
  const canRespond = !isPast && session.status === 'pending' && current?.response === 'pending';
  const canCancel = !!current && !isPast && session.status !== 'cancelled' && session.status !== 'declined';
  const dateText = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: session.timeZone }).format(new Date(session.startsAt));
  const timeText = `${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: session.timeZone }).format(new Date(session.startsAt))}–${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: session.timeZone }).format(new Date(session.endsAt))}`;
  return (
    <article className="rounded-2xl border border-card-border bg-card p-5 shadow-sm transition-transform hover:-translate-y-0.5" data-testid={`card-session-${session.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[hsl(var(--dawn-soft))] text-primary">{session.kind === 'circle' ? <Users className="h-5 w-5" /> : <CalendarClock className="h-5 w-5" />}</span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.17em] text-muted-foreground">{session.kind === 'circle' ? session.circleName || 'Circle class' : 'One-to-one review'}{session.kind === 'circle' ? ' · current members' : ''}</p>
            <h2 className="mt-1 truncate font-display text-xl font-medium">{session.title}</h2>
          </div>
        </div>
        <span className={cn('rounded-full px-3 py-1 text-xs font-semibold capitalize', statusStyle(isPast ? 'past' : session.status))} data-testid={`status-session-${session.id}`}>{isPast ? 'Past' : session.status}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-4 w-4" />{dateText}</span>
        <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4" />{timeText} <span className="text-xs">{session.timeZone}</span></span>
      </div>
      {session.passage && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium"><BookOpen className="h-3.5 w-3.5" />{surahLabel(chapters, session.passage.surah)} · {rangeLabel(session.passage.startAyah, session.passage.endAyah)}</p>}
      <div className="mt-4 border-t border-border pt-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">People · proposed by {session.creatorName}</p>
        <ul className="flex flex-wrap gap-2">
          {session.participants.map((p, i) => <li key={`${p.displayName}-${i}`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs">
            <span className="font-medium">{p.displayName}{p.isCurrentUser ? ' (you)' : ''}</span><span className={p.response === 'confirmed' ? 'text-[hsl(var(--forest-2))]' : p.response === 'declined' ? 'text-[hsl(var(--rose))]' : 'text-muted-foreground'}>· {p.response}</span>
          </li>)}
        </ul>
      </div>
      {(canRespond || canCancel) && <div className="mt-4 flex flex-wrap gap-2">
        {canRespond && <>
          <Button className="press rounded-full" onClick={() => onRespond(session.id, 'confirmed')} data-testid={`button-confirm-session-${session.id}`}><Check className="mr-1.5 h-4 w-4" /> Confirm</Button>
          <Button variant="outline" className="press rounded-full" onClick={() => onRespond(session.id, 'declined')} data-testid={`button-decline-session-${session.id}`}><X className="mr-1.5 h-4 w-4" /> Decline</Button>
        </>}
        {canCancel && <button type="button" onClick={() => onCancel(session)} className="ml-auto rounded-full px-3 py-2 text-sm font-semibold text-[hsl(var(--rose))] hover:bg-[hsl(var(--rose)/0.08)]" data-testid={`button-cancel-session-${session.id}`}>Cancel session</button>}
      </div>}
      <p className="mt-3 text-[11px] text-muted-foreground">Created {fmtInstant(session.createdAt, session.timeZone, { day: 'numeric', month: 'short' })}</p>
    </article>
  );
}

export default function Sessions() {
  const search = useSearch();
  const queryClient = useQueryClient();
  const { data: learning, isLoading: learningLoading, isError: learningError, refetch: refetchLearning } = useGetLearning({ query: { queryKey: getGetLearningQueryKey() } });
  const { data: shares } = useGetFeedbackShares({ query: { queryKey: getGetFeedbackSharesQueryKey() } });
  const { data: sessions, isLoading, isError, refetch } = useGetReviewSessions({ query: { queryKey: getGetReviewSessionsQueryKey() } });
  const createSession = useCreateReviewSession();
  const respond = useRespondToReviewSession();
  const cancel = useCancelReviewSession();
  const { toast } = useToast();
  const tz = safeTz(learning?.profile.timezone);
  const chapters = useChapterMap();
  const circleParam = useMemo(() => new URLSearchParams(search).get('circle') ?? '', [search]);
  const [open, setOpen] = useState(!!circleParam);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<ReviewSession | null>(null);
  const [kind, setKind] = useState<'individual' | 'circle'>(circleParam ? 'circle' : 'individual');
  const [shareId, setShareId] = useState('');
  const [circleId, setCircleId] = useState(circleParam);
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState({ startsAt: '', endsAt: '' });
  const [formError, setFormError] = useState('');
  const acceptedShares = (shares ?? []).filter((s) => s.accepted && !s.revoked);
  const circles = learning?.circles ?? [];
  const isLoadingAll = isLoading || learningLoading;
  useEffect(() => { setWhen(initialSessionWindow(tz)); }, [tz]);
  useEffect(() => {
    if (!circleParam) return;
    setKind('circle');
    setCircleId(circleParam);
    setOpen(true);
  }, [circleParam]);

  const afterMutation = () => {
    void queryClient.invalidateQueries({ queryKey: getGetReviewSessionsQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetLearningQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() });
  };
  const submit = () => {
    setFormError('');
    if (!title.trim()) { setFormError('Add a short title for this review.'); return; }
    if (!when.startsAt || !when.endsAt) { setFormError('Choose a start and end time.'); return; }
    let startsAt: Date;
    let endsAt: Date;
    try {
      startsAt = zonedLocalDateTime(when.startsAt, tz);
      endsAt = zonedLocalDateTime(when.endsAt, tz);
    } catch (e) {
      setFormError(errorMessage(e));
      return;
    }
    if (startsAt.getTime() <= Date.now()) { setFormError('Choose a future start time.'); return; }
    const duration = endsAt.getTime() - startsAt.getTime();
    if (duration < 15 * 60_000 || duration > 3 * 60 * 60_000) { setFormError('Sessions must be between 15 minutes and 3 hours.'); return; }
    if (kind === 'individual' && !shareId) { setFormError('Choose an accepted passage share.'); return; }
    if (kind === 'circle' && !circleId) { setFormError('Choose one of your circles.'); return; }
    const payload: ReviewSessionInput = {
      kind,
      ...(kind === 'individual' ? { feedbackShareId: shareId } : { circleId }),
      title: title.trim(),
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      timeZone: tz,
    };
    createSession.mutate({ data: payload }, {
      onSuccess: () => { afterMutation(); setOpen(false); setTitle(''); toast({ title: 'Review proposed', description: 'You are confirmed as the proposer. Others can confirm or decline from Sessions.' }); },
      onError: (e) => setFormError(errorMessage(e)),
    });
  };
  const respondTo = (id: string, response: 'confirmed' | 'declined') => respond.mutate({ id, data: { response } }, {
    onSuccess: () => { afterMutation(); toast({ title: response === 'confirmed' ? 'You are confirmed' : 'Response recorded' }); },
    onError: (e) => toast({ title: 'Could not update your response', description: errorMessage(e), variant: 'destructive' }),
  });
  const confirmCancel = () => {
    if (!cancelTarget) return;
    cancel.mutate({ id: cancelTarget.id }, {
      onSuccess: () => { afterMutation(); setCancelTarget(null); toast({ title: 'Session cancelled' }); },
      onError: (e) => toast({ title: 'Could not cancel session', description: errorMessage(e), variant: 'destructive' }),
    });
  };

  if (isLoadingAll) return <PageSkeleton />;
  if (isError || learningError || !sessions || !learning) return <ErrorState onRetry={() => { void refetch(); void refetchLearning(); }} />;
  const upcoming = sessions.filter((s) => (s.status === 'pending' || s.status === 'confirmed') && new Date(s.endsAt).getTime() >= Date.now()).sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const past = sessions.filter((s) => !((s.status === 'pending' || s.status === 'confirmed') && new Date(s.endsAt).getTime() >= Date.now())).sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
  const visible = tab === 'upcoming' ? upcoming : past;
  const selectedShare = acceptedShares.find((s) => s.id === shareId);

  return <div>
    <PageHeader eyebrow="Shared study time" title={<>Make room for <span className="text-[hsl(var(--forest-2))]">review.</span></>} sub="Arrange a focused one-to-one passage review with an accepted reviewer, or bring your current circle together for a class. No progress is shown here." actions={<Button className="press rounded-full" onClick={() => setOpen(true)} data-testid="button-open-session-form"><Plus className="mr-1.5 h-4 w-4" /> Arrange a review</Button>} />

    <Panel className="mb-6 flex items-start gap-3 border-[hsl(var(--forest)/0.14)] bg-[hsl(var(--lime)/0.10)]">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <p className="text-sm leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">A quiet agreement, not a call.</span> The person proposing is confirmed. Every other participant chooses whether to confirm. Circle sessions are for current members only; this schedule never displays members&rsquo; private progress.</p>
    </Panel>

    <div className="mb-4 flex gap-2" role="tablist" aria-label="Review sessions">
      {(['upcoming', 'past'] as const).map((key) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cn('rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors', tab === key ? 'bg-[hsl(var(--forest))] text-[hsl(var(--cream))]' : 'text-muted-foreground hover:bg-muted')} data-testid={`tab-sessions-${key}`}>{key}<span className="ml-2 font-mono text-xs opacity-70">{key === 'upcoming' ? upcoming.length : past.length}</span></button>)}
    </div>

    {visible.length ? <div className="space-y-4">{visible.map((s) => <SessionCard key={s.id} session={s} onRespond={respondTo} onCancel={setCancelTarget} />)}</div> :
      <EmptyState icon={<CalendarClock className="h-5 w-5" />} title={tab === 'upcoming' ? 'Nothing on the schedule yet' : 'No past reviews'} body={tab === 'upcoming' ? 'Set aside a time for one passage, or gather your circle for a class.' : 'Completed and earlier reviews will gather here.'} action={tab === 'upcoming' ? <Button className="press rounded-full" onClick={() => setOpen(true)}>Arrange a review</Button> : undefined} />}

    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle className="font-display text-2xl font-medium">Arrange a review</DialogTitle><DialogDescription>Choose who is gathering and agree on a time. You&rsquo;ll be confirmed as the proposer.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="session-kind">Review with</Label><select id="session-kind" className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" value={kind} onChange={(e) => setKind(e.target.value as 'individual' | 'circle')} data-testid="select-session-kind"><option value="individual">Accepted reviewer · one passage</option><option value="circle">My existing circle · class</option></select></div>
          {kind === 'individual' ? <div className="space-y-1.5"><Label htmlFor="session-share">Accepted passage</Label><select id="session-share" className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" value={shareId} onChange={(e) => setShareId(e.target.value)} data-testid="select-session-share"><option value="">Choose a passage</option>{acceptedShares.map((s) => <option key={s.id} value={s.id}>{s.owner ? `With ${s.reviewerName}` : `With ${s.learnerName}`} · {surahLabel(chapters, s.surah)} {rangeLabel(s.startAyah, s.endAyah)}</option>)}</select>{acceptedShares.length === 0 && <p className="text-xs text-muted-foreground">An accepted feedback share is needed before arranging one-to-one review. <Link href="/feedback" className="font-semibold text-primary underline">Open Feedback</Link></p>}</div>
            : <div className="space-y-1.5"><Label htmlFor="session-circle">Circle</Label><select id="session-circle" className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm" value={circleId} onChange={(e) => setCircleId(e.target.value)} data-testid="select-session-circle"><option value="">Choose a circle</option>{circles.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.members.length} members</option>)}</select><p className="text-xs text-muted-foreground">Only current circle members are included. Progress visibility stays under each member&rsquo;s control.</p></div>}
          <div className="space-y-1.5"><Label htmlFor="session-title">A short title</Label><Input id="session-title" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'circle' ? 'e.g. Weekly revision class' : 'e.g. Review of today’s passage'} data-testid="input-session-title" /></div>
          {selectedShare && kind === 'individual' && <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">Passage: {surahLabel(chapters, selectedShare.surah)} · {rangeLabel(selectedShare.startAyah, selectedShare.endAyah)}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="session-start">Starts</Label><Input id="session-start" type="datetime-local" min={formatDateTimeLocal(new Date(), tz)} value={when.startsAt} onChange={(e) => setWhen((prev) => ({ ...prev, startsAt: e.target.value }))} data-testid="input-session-start" /></div>
            <div className="space-y-1.5"><Label htmlFor="session-end">Ends</Label><Input id="session-end" type="datetime-local" min={when.startsAt} value={when.endsAt} onChange={(e) => setWhen((prev) => ({ ...prev, endsAt: e.target.value }))} data-testid="input-session-end" /></div>
          </div>
          <p className="text-xs text-muted-foreground">Times use your profile timezone: <span className="font-mono">{tz}</span>.</p>
          {formError && <p className="rounded-xl bg-[hsl(var(--rose)/0.08)] px-3 py-2 text-sm text-[hsl(var(--rose))]" role="alert">{formError}</p>}
        </div>
        <DialogFooter className="mt-3"><Button variant="outline" className="rounded-full" onClick={() => setOpen(false)}>Not now</Button><Button className="press rounded-full" disabled={createSession.isPending} onClick={submit} data-testid="button-create-session">{createSession.isPending ? 'Saving…' : 'Propose review'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog open={!!cancelTarget} onOpenChange={(isOpen) => !isOpen && setCancelTarget(null)}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Cancel this review?</AlertDialogTitle><AlertDialogDescription>This removes the session from the upcoming schedule for everyone invited.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep session</AlertDialogCancel><AlertDialogAction onClick={confirmCancel} disabled={cancel.isPending} data-testid="button-confirm-cancel-session">{cancel.isPending ? 'Cancelling…' : 'Cancel session'}</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </div>;
}
