import { Link } from 'wouter';
import { useClerk, useUser } from '@clerk/react';
import { LogOut } from 'lucide-react';
import { useGetLearning } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { ErrorState, PageHeader, PageSkeleton, Panel, PanelTitle } from '@/components/brand';
import { CopyCode } from '@/components/copy-code';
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
            {user?.id && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="text-sm font-semibold">Clerk user ID</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Use this account ID when configuring report-review access. It is not a password or access token.</p>
                <CopyCode code={user.id} codeTestId="text-clerk-user-id" buttonTestId="button-copy-clerk-user-id" />
              </div>
            )}
            <Button variant="outline" className="press mt-5 w-full" onClick={() => signOut({ redirectUrl: basePath || '/' })} data-testid="button-logout"><LogOut className="mr-2 h-4 w-4" /> Sign out</Button>
          </Panel>
          <Panel>
            <PanelTitle>Teacher feedback</PanelTitle>
            <p className="text-sm text-muted-foreground">Share one memorised passage at a time with someone you trust using a single-use code, and receive written comments. Only the surah and ayah range, your display name and any message you write are shared. You can revoke access at any time.</p>
            <Link href="/feedback" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline" data-testid="link-settings-feedback">Open teacher feedback</Link>
            <p className="mt-4 text-xs text-muted-foreground">Personal recitation recording is not part of this version. There is no audio upload.</p>
            <div className="mt-4 flex gap-4 text-sm"><Link href="/privacy" className="text-primary hover:underline">Privacy</Link><Link href="/terms" className="text-primary hover:underline">Terms</Link></div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
