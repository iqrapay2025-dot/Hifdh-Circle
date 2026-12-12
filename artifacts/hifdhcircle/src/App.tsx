import { useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp, Show, useAuth, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Link, Redirect, Route, Switch, useLocation, useSearch, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/app-shell';
import { BrandLoader, Wordmark } from '@/components/brand';
import NotFound from '@/pages/not-found';
import Home from '@/pages/home';
import Dashboard from '@/pages/dashboard';
import Plans from '@/pages/plans';
import PlanDetail from '@/pages/plan-detail';
import Quran from '@/pages/quran';
import Revision from '@/pages/revision';
import Progress from '@/pages/progress';
import Circles from '@/pages/circles';
import CircleDetail from '@/pages/circle-detail';
import Settings from '@/pages/settings';
import Feedback from '@/pages/feedback';
import WeeklyReviews from '@/pages/weekly-reviews';
import Notifications from '@/pages/notifications';
import Sessions from '@/pages/sessions';
import AdminReports from '@/pages/admin-reports';
import { PageMeta } from '@/hooks/use-page-meta';
import Onboarding from '@/pages/onboarding';
import { Privacy, Terms } from '@/pages/legal';
import { buildFeedbackInviteUrl, buildOnboardingInviteUrl, getSafeFeedbackInviteReturn, parseFeedbackInviteCode } from '@/lib/feedback-invite';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } } });

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg?v=calligraphy`,
  },
  variables: {
    colorPrimary: 'hsl(158 42% 20%)',
    colorForeground: 'hsl(158 38% 12%)',
    colorMutedForeground: 'hsl(158 10% 36%)',
    colorDanger: 'hsl(4 62% 46%)',
    colorBackground: 'hsl(60 25% 98.5%)',
    colorInput: 'hsl(70 22% 95%)',
    colorInputForeground: 'hsl(158 38% 12%)',
    colorNeutral: 'hsl(158 38% 12%)',
    fontFamily: 'Manrope, ui-sans-serif, sans-serif',
    borderRadius: '0.9rem',
  },
  elements: {
    rootBox: '!w-full !max-w-[440px] flex justify-center',
    cardBox: 'bg-[hsl(60_25%_98.5%)] rounded-3xl !w-full !max-w-[440px] overflow-hidden border border-[hsl(90_14%_86%)] shadow-xl',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'font-[Bricolage_Grotesque] text-[1.7rem] font-medium text-[hsl(158_38%_12%)]',
    headerSubtitle: 'text-[hsl(158_10%_36%)]',
    socialButtonsBlockButtonText: 'text-[hsl(158_38%_12%)] font-semibold',
    formFieldLabel: 'text-[hsl(158_38%_12%)] font-semibold',
    footerActionLink: 'text-[hsl(158_40%_24%)] font-semibold',
    footerActionText: 'text-[hsl(158_10%_36%)]',
    dividerText: 'text-[hsl(158_10%_36%)]',
    identityPreviewEditButton: 'text-[hsl(158_42%_20%)]',
    formFieldSuccessText: 'text-[hsl(158_40%_28%)]',
    alertText: 'text-[hsl(158_38%_12%)]',
    logoBox: 'h-20 justify-center',
    logoImage: 'h-20 w-24 object-contain',
    socialButtonsBlockButton: 'border border-[hsl(90_12%_84%)] bg-[hsl(70_22%_95%)]',
    formButtonPrimary: 'bg-[hsl(158_42%_20%)] text-[hsl(78_82%_62%)] rounded-full h-11 shadow-none',
    formFieldInput: 'bg-[hsl(70_22%_95%)] border-[hsl(90_12%_80%)] text-[hsl(158_38%_12%)] h-11',
    footerAction: 'justify-center',
    dividerLine: 'bg-[hsl(90_12%_84%)]',
    alert: 'bg-[hsl(4_62%_46%/0.08)] border-[hsl(4_62%_46%/0.3)]',
    otpCodeFieldInput: 'border-[hsl(90_12%_80%)] text-[hsl(158_38%_12%)]',
    formFieldRow: 'gap-3',
    main: 'gap-5',
    ...(import.meta.env.PROD
      ? {
          socialButtonsRoot: { display: 'none' },
          dividerRow: { display: 'none' },
        }
      : {}),
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="grain grid min-h-[100dvh] bg-background lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-[hsl(var(--forest))] p-10 text-[hsl(var(--cream))] lg:flex lg:flex-col lg:justify-between">
        <img src={`${basePath}/images/hero-study.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--forest))] via-[hsl(var(--forest)/0.6)] to-transparent" />
        <Link href="/" className="relative"><Wordmark light /></Link>
        <div className="relative max-w-md">
          <p className="font-display text-4xl font-semibold leading-tight">Keeping a passage is the work. <span className="text-[hsl(var(--lime))]">We keep the rhythm.</span></p>
          <p className="mt-4 text-sm text-[hsl(var(--cream)/0.7)]">Private by default. Shared only when you choose.</p>
        </div>
      </aside>
      <div className="relative flex flex-col items-center justify-center px-4 py-10">
        <div className="relative w-full">{children}</div>
        <p className="relative mt-6 text-center text-sm text-muted-foreground"><Link href="/" className="hover:underline">Home</Link> · <Link href="/privacy" className="hover:underline">Privacy</Link> · <Link href="/terms" className="hover:underline">Terms</Link></p>
      </div>
    </div>
  );
}

function SignInPage() {
  const search = useSearch();
  const inviteReturn = getSafeFeedbackInviteReturn(
    new URLSearchParams(search).get('returnTo'),
    window.location.origin,
    basePath,
  );
  const returnParam = inviteReturn ? `?returnTo=${encodeURIComponent(inviteReturn.url)}` : '';
  return (
    <AuthFrame>
      {inviteReturn && (
        <div className="mx-auto mb-4 max-w-md rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <p className="font-semibold">You’ve been invited to review a passage.</p>
          <p className="mt-1 text-muted-foreground">Sign in or create an account, and we’ll bring you back to the invitation.</p>
        </div>
      )}
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up${returnParam}`}
        fallbackRedirectUrl={`${basePath}/dashboard`}
        forceRedirectUrl={inviteReturn?.url}
      />
    </AuthFrame>
  );
}

function SignUpPage() {
  const search = useSearch();
  const inviteReturn = getSafeFeedbackInviteReturn(
    new URLSearchParams(search).get('returnTo'),
    window.location.origin,
    basePath,
  );
  const returnParam = inviteReturn ? `?returnTo=${encodeURIComponent(inviteReturn.url)}` : '';
  const redirectAfterSignup = inviteReturn
    ? buildOnboardingInviteUrl(inviteReturn.url, window.location.origin, basePath)
    : `${basePath}/onboarding`;
  return (
    <AuthFrame>
      {inviteReturn && (
        <div className="mx-auto mb-4 max-w-md rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <p className="font-semibold">You’re joining to review a passage.</p>
          <p className="mt-1 text-muted-foreground">After creating your account, add a name so your reviewer comments are clear, then we’ll return you to the invitation.</p>
        </div>
      )}
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in${returnParam}`}
        forceRedirectUrl={redirectAfterSignup}
      />
    </AuthFrame>
  );
}

function HomeRedirect() {
  const { isLoaded } = useAuth();
  if (!isLoaded) return <Home />;
  return (
    <>
      <Show when="signed-in"><Redirect to="/dashboard" /></Show>
      <Show when="signed-out"><Home /></Show>
    </>
  );
}

function protect(Page: ComponentType, shell = true) {
  return function Protected() {
    const { isLoaded } = useAuth();
    if (!isLoaded) return <BrandLoader fullScreen label="Loading your learning space" />;
    return (
      <>
        <Show when="signed-in">{shell ? <AppShell><Page /></AppShell> : <Page />}</Show>
        <Show when="signed-out"><Redirect to="/" /></Show>
      </>
    );
  };
}

function ProtectedFeedback() {
  const { isLoaded, isSignedIn } = useAuth();
  const search = useSearch();
  if (!isLoaded) return <BrandLoader fullScreen label="Loading your invitation" />;
  if (isSignedIn) return <AppShell><Feedback /></AppShell>;

  const code = parseFeedbackInviteCode(search);
  if (!code) return <Redirect to="/" />;

  const inviteUrl = buildFeedbackInviteUrl(code, window.location.origin, basePath);
  return <Redirect to={`/sign-in?returnTo=${encodeURIComponent(inviteUrl)}`} />;
}

const PDashboard = protect(Dashboard);
const PPlans = protect(Plans);
const PPlanDetail = protect(PlanDetail);
const PQuran = protect(Quran);
const PRevision = protect(Revision);
const PProgress = protect(Progress);
const PCircles = protect(Circles);
const PCircleDetail = protect(CircleDetail);
const PSettings = protect(Settings);
const PAdminReports = protect(AdminReports);
const POnboarding = protect(Onboarding, false);
const PSessions = protect(Sessions);
const PWeeklyReviews = protect(WeeklyReviews);
const PNotifications = protect(Notifications);

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: 'Welcome back', subtitle: 'Continue your hifdh where you left off' } },
        signUp: { start: { title: 'Begin your hifdh space', subtitle: 'Private by default. Shared only when you choose.' } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <PageMeta />
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={HomeRedirect} />
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route path="/privacy" component={Privacy} />
              <Route path="/terms" component={Terms} />
              <Route path="/onboarding" component={POnboarding} />
              <Route path="/dashboard" component={PDashboard} />
              <Route path="/plans" component={PPlans} />
              <Route path="/plans/:id" component={PPlanDetail} />
              <Route path="/quran" component={PQuran} />
              <Route path="/revision" component={PRevision} />
              <Route path="/progress" component={PProgress} />
              <Route path="/circles" component={PCircles} />
              <Route path="/circles/:id" component={PCircleDetail} />
              <Route path="/feedback" component={ProtectedFeedback} />
              <Route path="/weekly-reviews" component={PWeeklyReviews} />
              <Route path="/notifications" component={PNotifications} />
              <Route path="/sessions" component={PSessions} />
              <Route path="/admin/reports" component={PAdminReports} />
              <Route path="/settings" component={PSettings} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
