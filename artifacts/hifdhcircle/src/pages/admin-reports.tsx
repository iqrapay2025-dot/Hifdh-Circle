import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Clock3, Inbox, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  getGetAdminReportsQueryKey,
  useGetAdminAccess,
  useGetAdminReports,
  useUpdateAdminReportReview,
  type GetAdminReportsStatus,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle } from '@/components/brand';
import { useToast } from '@/hooks/use-toast';
import { errorMessage } from '@/lib/hifdh';

const filters: { value: GetAdminReportsStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'all', label: 'All reports' },
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function ReportQueue({ status, onStatusChange }: {
  status: GetAdminReportsStatus;
  onStatusChange: (status: GetAdminReportsStatus) => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const reports = useGetAdminReports({ status, limit: 100 });
  const update = useUpdateAdminReportReview();

  const changeReviewState = (id: string, reviewed: boolean) => {
    update.mutate({ id, data: { reviewed } }, {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getGetAdminReportsQueryKey() });
        toast({
          title: reviewed ? 'Report marked reviewed' : 'Report reopened',
          description: reviewed ? 'It is now in the reviewed queue.' : 'It is back in the open queue.',
        });
      },
      onError: (error) => toast({
        title: 'Could not update report',
        description: errorMessage(error),
        variant: 'destructive',
      }),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reports">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={status === filter.value}
            onClick={() => onStatusChange(filter.value)}
            className={`press rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              status === filter.value
                ? 'bg-[hsl(var(--forest))] text-[hsl(var(--cream))]'
                : 'border border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
            data-testid={`filter-admin-reports-${filter.value}`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <Panel>
        <PanelTitle aside={
          <span className="font-mono text-xs text-muted-foreground">
            {reports.data?.length ?? 0} shown
          </span>
        }>
          {status === 'open' ? 'Needs review' : status === 'reviewed' ? 'Reviewed reports' : 'All reports'}
        </PanelTitle>

        {reports.isLoading ? (
          <div className="space-y-3" aria-label="Loading reports">
            {[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-muted" />)}
          </div>
        ) : reports.isError ? (
          <ErrorState onRetry={() => { void reports.refetch(); }} message="Reports could not be loaded. Try again." />
        ) : reports.data?.length ? (
          <ul className="space-y-3">
            {reports.data.map((report) => {
              const reviewed = report.reviewedAt !== null;
              return (
                <li key={report.id} className="rounded-2xl border border-card-border bg-background/70 p-4 md:p-5" data-testid={`admin-report-${report.id}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                        {report.reference || 'General report'}
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed">{report.message}</p>
                      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock3 className="h-3.5 w-3.5" /> Submitted {formatDate(report.createdAt)}
                        {reviewed && report.reviewedAt && <span className="ml-2">· Reviewed {formatDate(report.reviewedAt)}</span>}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={reviewed ? 'outline' : 'default'}
                      className="press shrink-0 rounded-full"
                      disabled={update.isPending}
                      onClick={() => changeReviewState(report.id, !reviewed)}
                      data-testid={`button-review-${report.id}`}
                    >
                      {reviewed ? <><RotateCcw className="mr-1.5 h-4 w-4" /> Reopen</> : <><Check className="mr-1.5 h-4 w-4" /> Mark reviewed</>}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title={status === 'open' ? 'No open reports' : 'No reports in this view'}
            body={status === 'open' ? 'New reports will appear here for review.' : 'Try another filter to see other reports.'}
          />
        )}
      </Panel>
    </div>
  );
}

export default function AdminReports() {
  const [status, setStatus] = useState<GetAdminReportsStatus>('open');
  const access = useGetAdminAccess();

  if (access.isLoading) return <PageSkeleton />;
  if (access.isError) return <ErrorState onRetry={() => { void access.refetch(); }} message="Your report-review access could not be checked." />;

  if (!access.data?.isAdmin) {
    return (
      <div>
        <PageHeader
          eyebrow="Restricted area"
          title="Report review"
          sub="This private queue is limited to designated project operators."
        />
        <Panel className="border-[hsl(var(--dawn)/0.35)]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <h2 className="font-display text-xl font-medium">Access is not enabled for this account</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The project owner must add this Clerk account to the server-side admin allowlist. Reports and learner data have not been loaded.
              </p>
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Private operator tools"
        title="Report review"
        sub="Review user-submitted reports. This queue shows only each report’s reference, message and review dates—not learner plans, notes or progress."
      />
      <ReportQueue status={status} onStatusChange={setStatus} />
    </div>
  );
}
