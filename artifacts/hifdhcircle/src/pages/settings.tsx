import { Link } from 'wouter';
import { useClerk, useUser } from '@clerk/react';
import { LogOut } from 'lucide-react';
import { useGetLearning } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle } from '@/components/brand';
import { ProfileForm } from '@/components/profile-form';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function Settings() {
  const { isLoading, isError, refetch } = useGetLearning();
  const { signOut } = useClerk();
  const { user } = useUser();
  if (isLoading) return <PageSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  return (
    <div>
      <PageHeader eyebrow="Settings" title="Make it yours." sub="Your name, your day, your rhythm." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel><PanelTitle>Profile and study rhythm</PanelTitle><ProfileForm /></Panel>
        <aside className="space-y-6">
          <Panel>
            <PanelTitle>Account</PanelTitle>
            <p className="text-sm text-muted-foreground">Signed in as</p>
            <p className="font-semibold" data-testid="text-account-email">{user?.primaryEmailAddress?.emailAddress ?? 'your account'}</p>
            <Button variant="outline" className="press mt-5 w-full" onClick={() => signOut({ redirectUrl: basePath || '/' })} data-testid="button-logout"><LogOut className="mr-2 h-4 w-4" /> Sign out</Button>
          </Panel>
          <Panel>
            <PanelTitle>Teacher feedback</PanelTitle>
            <p className="text-sm text-muted-foreground">Share one memorised passage at a time with someone you trust. An accepted assessor can see that passage and any note, recording or message you attach—not your private revision notes or full history. Weekly reviews use active shares only; you see one after it is published and can print or save it as a PDF. You can revoke access at any time.</p>
            <Link href="/feedback" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline" data-testid="link-settings-feedback">Open teacher feedback</Link>
            <div className="mt-4 flex gap-4 text-sm"><Link href="/privacy" className="text-primary hover:underline">Privacy</Link><Link href="/terms" className="text-primary hover:underline">Terms</Link></div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
