import { useQueryClient } from '@tanstack/react-query';
import { Bell, CalendarClock, Check, ChevronRight, MessageSquareText, Mic2, ScrollText } from 'lucide-react';
import { Link } from 'wouter';
import { getGetNotificationsQueryKey, useGetLearning, useGetNotifications, useMarkNotificationRead } from '@workspace/api-client-react';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel } from '@/components/brand';
import { errorMessage, fmtInstant, safeTz } from '@/lib/hifdh';
import { useToast } from '@/hooks/use-toast';

const SUPPORTED_KINDS = new Set([
  'weekly_review_published',
  'teacher_feedback_added',
  'learner_note_added',
  'learner_recording_uploaded',
  'review_session_proposed',
]);

function noticeCopy(kind: string, actor: string) {
  if (kind === 'weekly_review_published') {
    return { icon: ScrollText, title: `${actor} shared a weekly review`, detail: 'A new private weekly review is ready for you.' };
  }
  if (kind === 'teacher_feedback_added') {
    return { icon: MessageSquareText, title: `${actor} left feedback on your passage`, detail: 'New written feedback is ready on your shared passage.' };
  }
  if (kind === 'learner_note_added') {
    return { icon: MessageSquareText, title: `${actor} added a passage note`, detail: 'A note was added to a shared passage.' };
  }
  if (kind === 'review_session_proposed') {
    return { icon: CalendarClock, title: `${actor} proposed a review session`, detail: 'A review session is waiting for your response.' };
  }
  return { icon: Mic2, title: `${actor} added a recording`, detail: 'A recording was added to a shared passage.' };
}

export default function Notifications() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: learning } = useGetLearning();
  const tz = safeTz(learning?.profile.timezone);
  const { data, isLoading, isError, refetch } = useGetNotifications({
    query: { queryKey: getGetNotificationsQueryKey(), refetchInterval: 30_000, refetchOnWindowFocus: true, staleTime: 0 },
  });
  const markRead = useMarkNotificationRead();

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;
  const items = data.items.filter((item) => SUPPORTED_KINDS.has(item.kind));
  const destination = (item: typeof items[number]) => {
    if (item.targetType === 'weekly_review') return `/weekly-reviews?id=${encodeURIComponent(item.targetId)}`;
    if (item.targetType === 'review_session') return '/sessions';
    return `/feedback?share=${encodeURIComponent(item.targetId)}`;
  };
  const markItemRead = (item: typeof items[number]) => {
    if (!item.readAt) {
      markRead.mutate({ id: item.id }, {
        onSuccess: () => { void queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() }); },
        onError: (e) => toast({ title: 'Could not mark as read', description: errorMessage(e), variant: 'destructive' }),
      });
    }
  };

  return <div className="space-y-7">
    <PageHeader eyebrow="Only for you" title={<>A small note <span className="text-[hsl(var(--forest-2))]">when something is shared.</span></>}
      sub="Updates from your accepted passage relationships, assessor feedback, weekly reviews and review sessions. These notices stay inside HifdhCircle." />
    <div className="flex items-center gap-3 rounded-2xl border border-[hsl(var(--forest)/0.14)] bg-[hsl(var(--lime)/0.12)] px-4 py-3">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-card text-primary"><Bell className="h-5 w-5" /></div>
      <div className="flex-1"><p className="font-semibold" data-testid="text-notification-unread">{data.unreadCount} unread</p><p className="text-xs text-muted-foreground">Recipient-only in-app updates</p></div>
    </div>
    {items.length === 0 ? <EmptyState title="Nothing new to share" body="When assessor feedback, a weekly review, a passage note, a recording or a review session is added, it will appear here." /> : (
      <Panel className="p-0">
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const copy = noticeCopy(item.kind, item.actorName);
            const Icon = copy.icon;
            return <li key={item.id} className={`flex items-center gap-3 px-4 py-5 transition-colors hover:bg-muted/50 sm:px-6 ${item.readAt ? '' : 'bg-[hsl(var(--lime)/0.08)]'}`}>
              <Link href={destination(item)} onClick={() => markItemRead(item)} className="group flex min-w-0 flex-1 items-center gap-4" data-testid={`link-notification-${item.id}`}>
                <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${item.readAt ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground'}`}><Icon className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold" data-testid={`text-notification-title-${item.id}`}>{copy.title}</p>
                    {!item.readAt && <span className="rounded-full bg-[hsl(var(--lime)/0.35)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary" data-testid={`status-notification-unread-${item.id}`}>New</span>}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{copy.detail}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">{fmtInstant(item.createdAt, tz)}</p>
                </div>
                {!item.readAt && <span className="sr-only">Unread</span>}
                <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </Link>
              {!item.readAt && (
                <button
                  type="button"
                  onClick={() => markItemRead(item)}
                  disabled={markRead.isPending}
                  className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
                  data-testid={`button-mark-read-${item.id}`}
                >
                  Mark read
                </button>
              )}
            </li>;
          })}
        </ul>
      </Panel>
    )}
    <p className="flex items-center gap-2 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5" />Notices for weekly reviews, assessor feedback, learner notes, recordings and review sessions are shown here.</p>
  </div>;
}
