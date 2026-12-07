import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowUpRight, KeyRound, Plus, Users } from 'lucide-react';
import { useCreateCircle, useGetLearning, useJoinCircle } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel } from '@/components/brand';
import { useToast } from '@/hooks/use-toast';
import { errorMessage, useInvalidateLearning } from '@/lib/hifdh';

export default function Circles() {
  const { data, isLoading, isError, refetch } = useGetLearning();
  const [, setLocation] = useLocation();
  const create = useCreateCircle();
  const join = useJoinCircle();
  const invalidate = useInvalidateLearning();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', goal: '', weeklyTarget: 20 });
  const [code, setCode] = useState('');

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const actions = (
    <>
      <Button variant="outline" className="press rounded-full" onClick={() => setJoinOpen(true)} data-testid="button-open-join"><KeyRound className="mr-1.5 h-4 w-4" /> Join with code</Button>
      <Button className="press rounded-full" onClick={() => setCreateOpen(true)} data-testid="button-open-create-circle"><Plus className="mr-1.5 h-4 w-4" /> New circle</Button>
    </>
  );

  return (
    <div>
      <PageHeader eyebrow="Circles" title="Learn alongside people you trust." sub="Circles are private and invite-only. You decide per circle whether your progress summary is visible to the others." actions={actions} />
      {data.circles.length === 0 ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="No circles yet" body="Start one for your family or study group and share the invite code, or join with a code someone gave you." action={actions} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {data.circles.map((c) => {
            const reviews = c.members.reduce((s, m) => s + (m.sharing ? m.reviewsThisWeek : 0), 0);
            return (
              <Link key={c.id} href={`/circles/${c.id}`} className="lift group block rounded-2xl border border-card-border bg-card p-6" data-testid={`card-circle-${c.id}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{c.owner ? 'You host' : 'Member'} · {c.members.length} people</p>
                    <h3 className="mt-1 font-display text-2xl font-medium">{c.name}</h3>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                {c.goal && <p className="mt-2 text-sm text-muted-foreground">{c.goal}</p>}
                <div className="mt-5 flex -space-x-2">
                  {c.members.slice(0, 6).map((m) => (
                    <span key={m.id} className="grid h-9 w-9 place-items-center rounded-full border-2 border-card bg-secondary font-display text-sm">{m.displayName.slice(0, 1).toUpperCase()}</span>
                  ))}
                </div>
                <p className="mt-4 font-mono text-xs text-muted-foreground">{reviews} shared reviews this week · target {c.weeklyTarget}</p>
              </Link>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="font-display text-2xl font-medium">Start a circle</DialogTitle><DialogDescription>You will get a private invite code to share.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label htmlFor="c-name">Name</Label><Input id="c-name" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Saturday Juz Amma group" data-testid="input-circle-name" /></div>
            <div className="space-y-1"><Label htmlFor="c-desc">Description</Label><Textarea id="c-desc" maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} data-testid="input-circle-description" /></div>
            <div className="space-y-1"><Label htmlFor="c-goal">Shared goal</Label><Input id="c-goal" maxLength={200} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="e.g. Revise together every week" data-testid="input-circle-goal" /></div>
            <div className="space-y-1"><Label htmlFor="c-target">Weekly review target</Label><Input id="c-target" type="number" min={1} max={1000} value={form.weeklyTarget} onChange={(e) => setForm({ ...form, weeklyTarget: Number(e.target.value) })} data-testid="input-circle-target" /></div>
            <Button className="press w-full" disabled={!form.name.trim() || form.weeklyTarget < 1 || create.isPending}
              onClick={() => create.mutate({ data: { ...form, name: form.name.trim() } }, {
                onSuccess: (c) => { invalidate(); setCreateOpen(false); toast({ title: 'Circle created' }); setLocation(`/circles/${c.id}`); },
                onError: (e) => toast({ title: 'Could not create circle', description: errorMessage(e), variant: 'destructive' }),
              })} data-testid="button-create-circle">{create.isPending ? 'Creating...' : 'Create circle'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="font-display text-2xl font-medium">Join a circle</DialogTitle><DialogDescription>Enter the invite code the host shared with you.</DialogDescription></DialogHeader>
          <Panel className="p-4">
            <Input value={code} onChange={(e) => setCode(e.target.value.trim())} maxLength={64} placeholder="Invite code" className="text-center font-mono tracking-[0.2em]" data-testid="input-join-code" />
            <Button className="press mt-3 w-full" disabled={code.length < 6 || join.isPending}
              onClick={() => join.mutate({ data: { code } }, {
                onSuccess: (c) => { invalidate(); setJoinOpen(false); setCode(''); toast({ title: `Joined ${c.name}`, description: 'Your progress stays private until you choose to share.' }); setLocation(`/circles/${c.id}`); },
                onError: (e) => toast({ title: 'Could not join', description: errorMessage(e), variant: 'destructive' }),
              })} data-testid="button-join-circle">{join.isPending ? 'Joining...' : 'Join'}</Button>
          </Panel>
        </DialogContent>
      </Dialog>
    </div>
  );
}
