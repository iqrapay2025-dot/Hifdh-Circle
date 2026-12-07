import { useQueryClient } from '@tanstack/react-query';
import { Bell, Check, ChevronRight, MessageSquareText, Mic2, ScrollText } from 'lucide-react';
import { Link } from 'wouter';
import { getGetNotificationsQueryKey, useGetNotifications, useMarkNotificationRead } from '@workspace/api-client-react';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel } from '@/components/brand';
import { errorMessage, fmtInstant, safeTz } from '@/lib/hifdh';
import { useToast } from '@/hooks/use-toast';

function noticeCopy(kind: string, actor: string) {
  if (kind === 'weekly_review_published') return { icon: ScrollText, title: `${actor} shared a weekly review`, detail: 'A new private review is ready for you.' };
  if (kind === 'learner_note_added') return { icon: MessageSquareText, title: `${actor} added a passage note`, detail: 'A note was added to a shared passage.' };
  return { icon: Mic2, title: `${actor} added a recording`, detail: 'A recording was added to a shared passage.' };
}

export default function Notifications() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data, isLoading, isError, refetch } = useGetNotifications({
    query: { queryKey: getGetNotificationsQueryKey(), refetchInterval: 30_000, refetchOnWindowFocus: true },
  });
  const markRead = useMarkNotificationRead();

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;
  const items = data.items.filter((item) => ['weekly_review_published', 'learner_note_added', 'learner_recording_uploaded'].includes(item.kind));
  const destination = (item: typeof items[number]) => item.targetType === 'weekly_review'
    ? `/weekly-reviews?id=${encodeURIComponent(item.targetId)}`
    : `/feedback?share=${encodeURIComponent(item.targetId)}`;
  const open = async (item: typeof items[number]) => {
    if (!item.readAt) {
      markRead.mutate({ id: item.id }, {
        onSuccess: () => { void queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() }); },
        onError: (e) => toast({ title: 'Could not mark as read', description: errorMessage(e), variant: 'destructive' }),
      });
    }
  };

  return <div className="space-y-7">
    <PageHeader eyebrow="Only for you" title={<>A small note <span className="text-[hsl(var(--forest-2))]">when something is shared.</span></>}
      sub="Updates from your accepted passage relationships and weekly reviews. These notices stay inside HifdhCircle." />
    <div className="flex items-center gap-3 rounded-2xl border border-[hsl(var(--forest)/0.14)] bg-[hsl(var(--lime)/0.12)] px-4 py-3">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-card text-primary"><Bell className="h-5 w-5" /></div>
      <div className="flex-1"><p className="font-semibold" data-testid="text-notification-unread">{data.unreadCount} unread</p><p className="text-xs text-muted-foreground">Recipient-only in-app updates</p></div>
    </div>
    {items.length === 0 ? <EmptyState title="Nothing new to share" body="When a review, passage note or recording is added to one of your accepted relationships, it will appear here." /> : (
      <Panel className="divide-y divide-border p-0">
        {items.map((item) => {
          const copy = noticeCopy(item.kind, item.actorName);
          const Icon = copy.icon;
          return <Link href={destination(item)} key={item.id} onClick={() => void open(item)} className={`group flex items-center gap-4 px-4 py-5 transition-colors hover:bg-muted/50 sm:px-6 ${item.readAt ? '' : 'bg-[hsl(var(--lime)/0.08)]'}`} data-testid={`link-notification-${item.id}`}>
            <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${item.readAt ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground'}`}><Icon className="h-5 w-5" /></div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold" data-testid={`text-notification-title-${item.id}`}>{copy.title}</p>{!item.readAt && <span className="rounded-full bg-[hsl(var(--lime)/0.35)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary" data-testid={`status-notification-unread-${item.id}`}>New</span>}</div>
              <p className="mt-0.5 text-sm text-muted-foreground">{copy.detail}</p><p className="mt-1 font-mono text-[11px] text-muted-foreground">{fmtInstant(item.createdAt, safeTz())}</p>
            </div>
            {!item.readAt && <span className="sr-only">Unread</span>}
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
          </Link>;
        })}
      </Panel>
    )}
    <p className="flex items-center gap-2 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5" />Only notices for reviews, learner notes and recordings are shown here.</p>
  </div>;
}
