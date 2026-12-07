import { useState } from 'react';
import { Link, useParams } from 'wouter';
import { ArrowLeft, EyeOff, RefreshCw, UserMinus, CalendarClock } from 'lucide-react';
import { CopyCode } from '@/components/copy-code';
import { ReportDialog } from '@/components/report-dialog';
import { useGetLearning, useUpdateCircle, type CircleUpdate } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { EmptyState, ErrorState, PageSkeleton, Panel, PanelTitle, Ring } from '@/components/brand';
import { useToast } from '@/hooks/use-toast';
import { errorMessage, fmtInstant, safeTz, useInvalidateLearning } from '@/lib/hifdh';

export default function CircleDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, refetch } = useGetLearning();
  const update = useUpdateCircle();
  const invalidate = useInvalidateLearning();
  const { toast } = useToast();
  const [goal, setGoal] = useState<string | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [rotating, setRotating] = useState(false);

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;
  const c = data.circles.find((x) => x.id === id);
  if (!c) return <EmptyState title="Circle not found" body="You may not be a member, or the link is incomplete." action={<Link href="/circles" className="font-semibold text-primary">Back to circles</Link>} />;

  const mutate = (body: CircleUpdate, msg: string, after?: () => void) =>
    update.mutate({ id: c.id, data: body }, {
      onSuccess: () => { invalidate(); toast({ title: msg }); after?.(); },
      onError: (e) => toast({ title: 'Update failed', description: errorMessage(e), variant: 'destructive' }),
    });

  const shared = c.members.filter((m) => m.sharing);
  const weekReviews = shared.reduce((s, m) => s + m.reviewsThisWeek, 0);
  const g = goal ?? c.goal;
  const t = target ?? c.weeklyTarget;

  return (
    <div>
      <Link href="/circles" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" data-testid="link-back-circles"><ArrowLeft className="h-4 w-4" /> Circles</Link>
      <header className="rise mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[hsl(var(--forest-2))]">{c.owner ? 'You host this circle' : 'Private circle'}</p>
        <h1 className="mt-2 font-display text-4xl font-medium tracking-tight md:text-5xl" data-testid="text-circle-name">{c.name}</h1>
        {c.description && <p className="mt-3 max-w-2xl text-muted-foreground">{c.description}</p>}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel>
            <PanelTitle aside={<span className="font-mono text-xs text-muted-foreground">{c.members.length} member{c.members.length === 1 ? '' : 's'}</span>}>Members</PanelTitle>
            <ul className="divide-y divide-border">
              {c.members.map((m) => (
                <li key={m.id} className="flex items-center gap-4 py-3" data-testid={`row-member-${m.id}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary font-display">{m.displayName.slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{m.displayName} {m.role === 'owner' && <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">host</span>}</p>
                    {m.sharing ? (
                      <p className="font-mono text-xs text-muted-foreground">{m.memorisedAyahs} ayah{m.memorisedAyahs === 1 ? '' : 's'} memorised · {m.reviewsThisWeek} review{m.reviewsThisWeek === 1 ? '' : 's'} this week</p>
                    ) : (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="h-3 w-3" /> Progress kept private</p>
                    )}
                  </div>
                  {c.owner && m.role !== 'owner' && (
                    <button onClick={() => setRemoving({ id: m.id, name: m.displayName })} className="rounded-full p-2 text-muted-foreground hover:bg-[hsl(var(--rose)/0.1)] hover:text-[hsl(var(--rose))]" aria-label={`Remove ${m.displayName}`} data-testid={`button-remove-${m.id}`}><UserMinus className="h-4 w-4" /></button>
                  )}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <div className="flex items-start gap-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[hsl(var(--dawn-soft))] text-[hsl(var(--forest))]"><CalendarClock className="h-5 w-5" /></div>
              <div className="flex-1">
                <p className="font-semibold">Arrange a circle review</p>
                <p className="mt-1 text-sm text-muted-foreground">Invite current circle members to agree on a time. Progress remains private unless each person has chosen to share it.</p>
                <Button asChild className="press mt-4 rounded-full" data-testid="link-schedule-circle">
                  <Link href={`/sessions?circle=${encodeURIComponent(c.id)}`}>Schedule a class</Link>
                </Button>
              </div>
            </div>
          </Panel>
          {c.owner && (
            <Panel>
              <PanelTitle>Circle goal</PanelTitle>
              <div className="grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
                <div className="space-y-1"><Label htmlFor="cg">Goal</Label><Input id="cg" maxLength={200} value={g} onChange={(e) => setGoal(e.target.value)} data-testid="input-edit-goal" /></div>
                <div className="space-y-1"><Label htmlFor="ct">Weekly target</Label><Input id="ct" type="number" min={1} max={1000} value={t} onChange={(e) => setTarget(Number(e.target.value))} data-testid="input-edit-target" /></div>
                <Button className="press" disabled={update.isPending || t < 1 || (g === c.goal && t === c.weeklyTarget)} onClick={() => mutate({ goal: g, weeklyTarget: t }, 'Goal updated', () => { setGoal(null); setTarget(null); })} data-testid="button-save-goal">Save</Button>
              </div>
            </Panel>
          )}
        </div>

        <aside className="space-y-6">
          <Panel className="flex flex-col items-center text-center">
            <Ring value={c.weeklyTarget ? weekReviews / c.weeklyTarget : 0} size={130}>
              <div><p className="font-display text-3xl">{weekReviews}</p><p className="text-[11px] text-muted-foreground">of {c.weeklyTarget}</p></div>
            </Ring>
            <p className="mt-3 text-sm text-muted-foreground">Reviews this week from members who share</p>
            {c.goal && <p className="mt-2 font-display text-lg">{c.goal}</p>}
          </Panel>

          <Panel>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold">Share my progress here</p>
                <p className="mt-1 text-xs text-muted-foreground">Shows your memorised ayah count and weekly reviews to this circle only. Off by default.</p>
              </div>
              <Switch checked={c.shareProgress} disabled={update.isPending} onCheckedChange={(v) => mutate({ shareProgress: v }, v ? 'Now sharing with this circle' : 'Progress hidden from this circle')} data-testid="switch-share-progress" />
            </div>
          </Panel>

          {c.owner && c.inviteCode && (
            <Panel className="bg-sidebar text-sidebar-foreground">
              <p className="font-mono text-[11px] uppercase tracking-wider text-sidebar-primary">Invite code</p>
              <CopyCode code={c.inviteCode} codeTestId="text-invite-code" buttonTestId="button-copy-invite" dark />
              {c.inviteExpiresAt && <p className="mt-2 text-xs text-sidebar-foreground/60">Expires {fmtInstant(c.inviteExpiresAt, safeTz(data.profile.timezone), { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
              <button onClick={() => setRotating(true)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sidebar-foreground/80 hover:text-sidebar-foreground" data-testid="button-rotate-invite"><RefreshCw className="h-3.5 w-3.5" /> Revoke and issue a new code</button>
            </Panel>
          )}
          <Panel>
            <PanelTitle>Something not right?</PanelTitle>
            <p className="text-sm text-muted-foreground">Report circle content such as the name, description or goal if it is inappropriate.</p>
            <ReportDialog reference={`circle:${c.id}`} label="Report circle content" testId="button-report-circle" />
          </Panel>
        </aside>
      </div>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle><AlertDialogDescription>They will lose access to this circle. Their own learning records are not affected.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => removing && mutate({ removeMemberId: removing.id }, 'Member removed', () => setRemoving(null))} data-testid="button-confirm-remove">Remove</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={rotating} onOpenChange={setRotating}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Rotate the invite code?</AlertDialogTitle><AlertDialogDescription>The current code stops working immediately. Existing members stay.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => mutate({ revokeInvite: true }, 'New invite code issued')} data-testid="button-confirm-rotate">Rotate code</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
