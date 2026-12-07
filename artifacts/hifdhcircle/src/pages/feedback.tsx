import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Inbox, KeyRound, Link2, MessageSquareText, Send, ShieldOff, X } from 'lucide-react';
import {
  getGetFeedbackSharesQueryKey,
  useAcceptFeedbackInvite,
  useAddTeacherFeedback,
  useCreateFeedbackShare,
  useGetFeedbackShares,
  useGetLearning,
  useRevokeFeedbackShare,
  type FeedbackShare,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle } from '@/components/brand';
import { CopyCode } from '@/components/copy-code';
import { selectClass } from '@/components/plan-dialog';
import { useToast } from '@/hooks/use-toast';
import { errorMessage, fmtInstant, rangeLabel, readerHref, safeTz, surahLabel, useChapterMap } from '@/lib/hifdh';
import { buildFeedbackInviteUrl, parseFeedbackInviteCode } from '@/lib/feedback-invite';
import { cn } from '@/lib/utils';

function shareStatus(s: FeedbackShare): { label: string; tone: string } {
  if (s.revoked) return { label: 'Revoked', tone: 'bg-[hsl(var(--rose)/0.12)] text-[hsl(var(--rose))]' };
  if (s.accepted) return { label: 'Active', tone: 'bg-[hsl(var(--lime)/0.35)] text-[hsl(var(--forest))]' };
  if (new Date(s.inviteExpiresAt).getTime() < Date.now()) return { label: 'Invite expired', tone: 'bg-muted text-muted-foreground' };
  return { label: 'Awaiting reviewer', tone: 'bg-accent text-accent-foreground' };
}

function useInvalidateFeedback() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: getGetFeedbackSharesQueryKey() });
}

function CopyInvitationLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const inviteUrl = useMemo(
    () => buildFeedbackInviteUrl(code, window.location.origin, import.meta.env.BASE_URL),
    [code],
  );

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setFailed(false);
    } catch {
      setCopied(false);
      setFailed(true);
    }
  };

  return (
    <div className="mt-4">
      <Button type="button" className="press rounded-full" onClick={() => void copy()} data-testid="button-copy-feedback-link">
        {copied ? <Check className="mr-1.5 h-4 w-4" /> : <Link2 className="mr-1.5 h-4 w-4" />}
        {copied ? 'Invitation link copied' : 'Copy invitation link'}
      </Button>
      <p className="mt-2 break-all rounded-xl bg-sidebar-accent px-3 py-2 font-mono text-xs text-sidebar-foreground" tabIndex={0} aria-label="Invitation link; select to copy manually" data-testid="text-feedback-link">
        {inviteUrl}
      </p>
      <p role="status" aria-live="polite" className="mt-1 min-h-4 text-xs text-sidebar-foreground/70" data-testid="status-copy-feedback-link">
        {failed ? 'Could not copy automatically. Select the link above and copy it manually.' : copied ? 'Send this link privately to your reviewer.' : ''}
      </p>
    </div>
  );
}

function ShareForm({ initialRevision, onCreated }: { initialRevision: string; onCreated: (code: string, share: FeedbackShare) => void }) {
  const { data } = useGetLearning();
  const chapters = useChapterMap();
  const create = useCreateFeedbackShare();
  const invalidate = useInvalidateFeedback();
  const { toast } = useToast();
  const revisions = data?.revisions ?? [];
  const [draftRevisionId, setRevisionId] = useState(initialRevision);
  const revisionId = revisions.some((r) => r.id === draftRevisionId) ? draftRevisionId : revisions[0]?.id ?? '';
  const [message, setMessage] = useState('');
  const chosen = revisions.find((r) => r.id === revisionId);

  if (revisions.length === 0) {
    return <p className="text-sm text-muted-foreground">Once you mark a portion memorised, it can be shared here for feedback. <Link href="/plans" className="font-semibold text-primary hover:underline">Go to plans</Link></p>;
  }

  const submit = () =>
    create.mutate({ data: message.trim() ? { revisionId, message: message.trim() } : { revisionId } }, {
      onSuccess: (res) => { invalidate(); setMessage(''); onCreated(res.code, res.share); },
      onError: (e) => toast({ title: 'Could not create invitation', description: errorMessage(e), variant: 'destructive' }),
    });

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="fb-revision">Memorised passage</Label>
        <select id="fb-revision" className={selectClass} value={revisionId} onChange={(e) => setRevisionId(e.target.value)} data-testid="select-feedback-revision">
          {revisions.map((r) => <option key={r.id} value={r.id}>{surahLabel(chapters, r.surah)} · {rangeLabel(r.startAyah, r.endAyah)}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fb-message">Message to your reviewer <span className="font-normal text-muted-foreground">(optional)</span></Label>
        <Textarea id="fb-message" maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. I keep mixing up the ending of ayah 4." data-testid="input-feedback-message" />
        <p className="text-right font-mono text-[11px] text-muted-foreground">{message.length}/1000</p>
      </div>
      <div className="rounded-2xl border border-dashed border-[hsl(var(--forest)/0.3)] bg-[hsl(var(--lime)/0.12)] p-4 text-sm">
        <p className="font-semibold">What the reviewer will see</p>
        <ul className="mt-2 space-y-1 text-muted-foreground">
          <li>{chosen ? `${surahLabel(chapters, chosen.surah)}, ${rangeLabel(chosen.startAyah, chosen.endAyah)}` : 'The selected passage'}</li>
          <li>Your display name{message.trim() ? ' and the message above' : ''}</li>
          <li>Comments written on this share</li>
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">Not shared: your notes, review history, email, plans or circles.</p>
      </div>
      <Button className="press h-11 w-full rounded-full" disabled={!revisionId || create.isPending} onClick={submit} data-testid="button-create-feedback">
        <Send className="mr-1.5 h-4 w-4" /> {create.isPending ? 'Creating invitation...' : 'Create single-use invitation'}
      </Button>
    </div>
  );
}

function AcceptForm({ initialCode, onAccepted }: { initialCode: string; onAccepted: (s: FeedbackShare) => void }) {
  const [code, setCode] = useState(initialCode);
  const accept = useAcceptFeedbackInvite();
  const invalidate = useInvalidateFeedback();
  const { toast } = useToast();
  const trimmed = code.trim();
  const valid = trimmed.length >= 16 && trimmed.length <= 32;

  useEffect(() => { setCode(initialCode); }, [initialCode]);

  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!valid) return; accept.mutate({ data: { code: trimmed } }, {
      onSuccess: (s) => { invalidate(); setCode(''); toast({ title: 'Invitation accepted', description: `You can now comment on ${s.learnerName}\u2019s passage.` }); onAccepted(s); },
      onError: (e) => toast({ title: 'Invitation not accepted', description: errorMessage(e), variant: 'destructive' }),
    }); }}>
      {initialCode && <p className="text-sm text-muted-foreground">Your invitation code is filled in. Press Accept to open the selected passage.</p>}
      <Label htmlFor="fb-code">Invitation code</Label>
      <div className="flex gap-2">
        <Input id="fb-code" value={code} maxLength={32} autoComplete="off" onChange={(e) => setCode(e.target.value)} placeholder="16 to 32 characters" className="font-mono" data-testid="input-feedback-code" />
        <Button type="submit" className="press rounded-full" disabled={!valid || accept.isPending} data-testid="button-accept-feedback">{accept.isPending ? 'Checking...' : 'Accept'}</Button>
      </div>
      <p className="text-xs text-muted-foreground">Codes work once and expire 7 days after they are created.</p>
    </form>
  );
}

function ShareDetail({ share, tz, onRevoked }: { share: FeedbackShare; tz: string; onRevoked: () => void }) {
  const chapters = useChapterMap();
  const add = useAddTeacherFeedback();
  const revoke = useRevokeFeedbackShare();
  const invalidate = useInvalidateFeedback();
  const { toast } = useToast();
  const [comment, setComment] = useState('');
  const [confirm, setConfirm] = useState(false);
  const st = shareStatus(share);
  const canComment = !share.owner && share.accepted && !share.revoked;
  const valid = comment.trim().length >= 3 && comment.trim().length <= 2000;

  return (
    <Panel className="rise" >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{share.owner ? `Shared by you${share.reviewerName ? ` with ${share.reviewerName}` : ''}` : `From ${share.learnerName}`}</p>
          <h2 className="mt-1 font-display text-3xl font-medium" data-testid="text-share-passage">{surahLabel(chapters, share.surah)}</h2>
          <p className="text-sm text-muted-foreground">{rangeLabel(share.startAyah, share.endAyah)}</p>
        </div>
        <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', st.tone)} data-testid="status-share">{st.label}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={readerHref(share.surah, share.startAyah, share.endAyah)} className="press inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted" data-testid="link-share-reader">Open passage in reader</Link>
        {share.owner && !share.revoked && (
          <button type="button" onClick={() => setConfirm(true)} className="press inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--rose)/0.4)] px-4 py-2 text-sm font-semibold text-[hsl(var(--rose))] hover:bg-[hsl(var(--rose)/0.06)]" data-testid="button-revoke-share">
            <ShieldOff className="h-4 w-4" /> Revoke access
          </button>
        )}
      </div>

      {share.message && (
        <blockquote className="mt-5 rounded-2xl bg-muted px-4 py-3 text-sm">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Learner&rsquo;s message</p>
          {share.message}
        </blockquote>
      )}
      {share.owner && !share.accepted && !share.revoked && (
        <p className="mt-4 text-sm text-muted-foreground">Invitation expires {fmtInstant(share.inviteExpiresAt, tz)}. The code was shown once when you created it. If it was lost, revoke this and create a new one.</p>
      )}

      <div className="mt-6">
        <h3 className="font-display text-xl">Comments</h3>
        {share.comments.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No comments yet.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {share.comments.map((c) => (
              <li key={c.id} className="rounded-2xl border border-card-border bg-background/60 p-4" data-testid={`comment-${c.id}`}>
                <div className="flex justify-between gap-3 text-xs"><span className="font-semibold">{c.authorName}</span><span className="font-mono text-muted-foreground">{fmtInstant(c.createdAt, tz)}</span></div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{c.comment}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      {canComment && (
        <div className="mt-5 space-y-2">
          <Label htmlFor="fb-comment">Your feedback</Label>
          <Textarea id="fb-comment" maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Written comments on this passage (3 to 2000 characters)" data-testid="input-teacher-comment" />
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-muted-foreground">{comment.trim().length}/2000</span>
            <Button className="press rounded-full" disabled={!valid || add.isPending} onClick={() => add.mutate({ id: share.id, data: { comment: comment.trim() } }, {
              onSuccess: () => { invalidate(); setComment(''); toast({ title: 'Feedback sent' }); },
              onError: (e) => { invalidate(); toast({ title: 'Feedback not sent', description: errorMessage(e), variant: 'destructive' }); },
            })} data-testid="button-add-comment">{add.isPending ? 'Sending...' : 'Send feedback'}</Button>
          </div>
        </div>
      )}
      {share.owner && share.revoked && <p className="mt-4 text-xs text-muted-foreground">The reviewer no longer has access. Earlier comments stay here for you.</p>}

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke access to this passage?</AlertDialogTitle>
            <AlertDialogDescription>The reviewer loses access immediately and the invitation code stops working. You keep any comments already written.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => revoke.mutate({ id: share.id }, {
              onSuccess: () => { invalidate(); toast({ title: 'Access revoked' }); onRevoked(); },
              onError: (e) => toast({ title: 'Could not revoke', description: errorMessage(e), variant: 'destructive' }),
            })} data-testid="button-confirm-revoke">Revoke</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}

export default function Feedback() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const initialRevision = useMemo(() => new URLSearchParams(search).get('revision') ?? '', [search]);
  const inviteCode = parseFeedbackInviteCode(search);
  const { data: learning } = useGetLearning();
  const tz = safeTz(learning?.profile.timezone);
  const { data: shares, isLoading, isError, refetch } = useGetFeedbackShares({ query: { queryKey: getGetFeedbackSharesQueryKey(), refetchInterval: 15_000, refetchOnWindowFocus: true, staleTime: 0 } });
  const chapters = useChapterMap();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [freshCode, setFreshCode] = useState<string | null>(null);

  if (isLoading) return <PageSkeleton />;
  if (isError || !shares) return <ErrorState onRetry={() => refetch()} />;

  const mine = shares.filter((s) => s.owner);
  const reviewing = shares.filter((s) => !s.owner);
  // Always derive the selected object from the latest query data.
  const selected = shares.find((s) => s.id === selectedId) ?? null;

  const Row = ({ s }: { s: FeedbackShare }) => {
    const st = shareStatus(s);
    return (
      <li>
        <button type="button" onClick={() => setSelectedId(s.id)} aria-current={selectedId === s.id}
          className={cn('flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors', selectedId === s.id ? 'bg-[hsl(var(--forest))] text-[hsl(var(--cream))]' : 'hover:bg-muted')}
          data-testid={`button-share-${s.id}`}>
          <span className="min-w-0">
            <span className="block truncate font-semibold">{surahLabel(chapters, s.surah)} <span className="font-normal opacity-70">{s.startAyah}&ndash;{s.endAyah}</span></span>
            <span className="block truncate text-xs opacity-70">{s.owner ? (s.reviewerName || 'No reviewer yet') : s.learnerName} · {s.comments.length} comment{s.comments.length === 1 ? '' : 's'}</span>
          </span>
          <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', st.tone)}>{st.label}</span>
        </button>
      </li>
    );
  };

  return (
    <div>
      <PageHeader eyebrow="Teacher feedback" title={<>Ask someone you trust <span className="text-[hsl(var(--forest-2))]">to listen.</span></>}
        sub="Share one memorised passage with a teacher, parent or friend and receive written comments. HifdhCircle does not verify reviewers; feedback is from the person you invite." />

      {freshCode && (
        <Panel className="rise mb-6 bg-sidebar text-sidebar-foreground">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-sidebar-primary">Private reviewer invitation</p>
              <p className="mt-1 text-sm text-sidebar-foreground/80">Send the link or code privately. It works once, expires in 7 days, and is shown only now—save it before closing this message.</p>
            </div>
            <button type="button" onClick={() => setFreshCode(null)} aria-label="Dismiss code" className="rounded-full p-1.5 hover:bg-sidebar-accent" data-testid="button-dismiss-code"><X className="h-4 w-4" /></button>
          </div>
          <CopyInvitationLink code={freshCode} />
          <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-sidebar-foreground/70">Or send the code manually</p>
          <CopyCode code={freshCode} codeTestId="text-feedback-code" buttonTestId="button-copy-feedback-code" dark />
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-6">
          <Panel>
            <PanelTitle>Share a passage</PanelTitle>
            <ShareForm initialRevision={initialRevision} onCreated={(code, s) => { setFreshCode(code); setSelectedId(s.id); }} />
          </Panel>
          <Panel>
            <PanelTitle aside={<KeyRound className="h-4 w-4 text-muted-foreground" />}>{inviteCode ? 'Invitation ready' : 'Reviewing for someone?'}</PanelTitle>
            <AcceptForm
              initialCode={inviteCode ?? ''}
              onAccepted={(s) => {
                setSelectedId(s.id);
                if (inviteCode) setLocation('/feedback');
              }}
            />
          </Panel>
        </div>

        <div className="space-y-6">
          {shares.length === 0 ? (
            <EmptyState icon={<Inbox className="h-5 w-5" />} title="No shared passages yet" body="Create an invitation for a passage you have memorised, or accept a code someone gave you." />
          ) : (
            <Panel>
              {mine.length > 0 && (<><p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Your passages</p><ul className="space-y-1">{mine.map((s) => <Row key={s.id} s={s} />)}</ul></>)}
              {reviewing.length > 0 && (<><p className={cn('mb-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground', mine.length > 0 && 'mt-5')}>Reviewing for others</p><ul className="space-y-1">{reviewing.map((s) => <Row key={s.id} s={s} />)}</ul></>)}
            </Panel>
          )}
          {selected ? (
            <ShareDetail key={selected.id} share={selected} tz={tz} onRevoked={() => undefined} />
          ) : shares.length > 0 && (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground"><MessageSquareText className="h-5 w-5" /> Select a passage to read or write comments.</div>
          )}
        </div>
      </div>
    </div>
  );
}
