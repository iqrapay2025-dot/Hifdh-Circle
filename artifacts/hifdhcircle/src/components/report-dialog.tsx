import { useState } from 'react';
import { Flag } from 'lucide-react';
import { useCreateReport } from '@workspace/api-client-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { errorMessage } from '@/lib/hifdh';

export function ReportDialog({ reference, label, testId }: { reference: string; label: string; testId: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const report = useCreateReport();
  const { toast } = useToast();
  const valid = message.trim().length >= 5 && message.trim().length <= 2000;

  const submit = () =>
    report.mutate({ data: { reference, message: message.trim() } }, {
      onSuccess: () => { setOpen(false); setMessage(''); toast({ title: 'Report sent', description: 'Thank you. It has been recorded for review.' }); },
      onError: (e) => toast({ title: 'Report not sent', description: errorMessage(e), variant: 'destructive' }),
    });

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="press mt-4 inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted" data-testid={testId}>
        <Flag className="h-4 w-4" /> {label}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-medium">{label}</DialogTitle>
            <DialogDescription>Describe what is wrong. The reference and your message are stored for review.</DialogDescription>
          </DialogHeader>
          <Textarea value={message} maxLength={2000} onChange={(e) => setMessage(e.target.value)} placeholder="At least 5 characters" data-testid="input-report-message" />
          <Button className="press w-full" disabled={!valid || report.isPending} onClick={submit} data-testid="button-submit-report">
            {report.isPending ? 'Sending...' : 'Send report'}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
