import { useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Link, Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/app-shell';
import { StarMotif } from '@/components/brand';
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
import Onboarding from '@/pages/onboarding';
import { Privacy, Terms } from '@/pages/legal';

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
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: 'hsl(196 58% 24%)',
    colorForeground: 'hsl(200 45% 14%)',
    colorMutedForeground: 'hsl(200 14% 38%)',
    colorDanger: 'hsl(4 62% 46%)',
    colorBackground: 'hsl(42 45% 98%)',
    colorInput: 'hsl(40 38% 96%)',
    colorInputForeground: 'hsl(200 45% 14%)',
    colorNeutral: 'hsl(200 45% 14%)',
    fontFamily: 'Manrope, ui-sans-serif, sans-serif',
    borderRadius: '0.85rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[hsl(42_45%_98%)] rounded-3xl w-[440px] max-w-full overflow-hidden border border-[hsl(36_24%_86%)] shadow-xl',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'font-[Fraunces] text-[1.7rem] font-medium text-[hsl(200_45%_14%)]',
    headerSubtitle: 'text-[hsl(200_14%_38%)]',
    socialButtonsBlockButtonText: 'text-[hsl(200_45%_14%)] font-semibold',
    formFieldLabel: 'text-[hsl(200_45%_14%)] font-semibold',
    footerActionLink: 'text-[hsl(26_70%_30%)] font-semibold',
    footerActionText: 'text-[hsl(200_14%_38%)]',
    dividerText: 'text-[hsl(200_14%_38%)]',
    identityPreviewEditButton: 'text-[hsl(196_58%_24%)]',
    formFieldSuccessText: 'text-[hsl(158_30%_32%)]',
    alertText: 'text-[hsl(200_45%_14%)]',
    logoBox: 'h-12 justify-center',
    logoImage: 'h-12 w-12',
    socialButtonsBlockButton: 'border border-[hsl(36_22%_84%)] bg-[hsl(40_38%_96%)]',
    formButtonPrimary: 'bg-[hsl(196_58%_24%)] text-[hsl(40_45%_97%)] rounded-full h-11 shadow-none',
    formFieldInput: 'bg-[hsl(40_38%_96%)] border-[hsl(36_20%_80%)] text-[hsl(200_45%_14%)] h-11',
    footerAction: 'justify-center',
    dividerLine: 'bg-[hsl(36_22%_84%)]',
    alert: 'bg-[hsl(4_62%_46%/0.08)] border-[hsl(4_62%_46%/0.3)]',
    otpCodeFieldInput: 'border-[hsl(36_20%_80%)] text-[hsl(200_45%_14%)]',
    formFieldRow: 'gap-3',
    main: 'gap-5',
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="grain relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="lattice-ink pointer-events-none absolute inset-0" />
      <StarMotif className="spin-slow pointer-events-none absolute -left-40 -top-40 h-[32rem] w-[32rem] text-[hsl(var(--dawn)/0.35)]" />
      <div className="relative w-full">{children}</div>
      <p className="relative mt-6 text-center text-sm text-muted-foreground">Memorise together. Retain what you learn. · <Link href="/privacy" className="hover:underline">Privacy</Link> · <Link href="/terms" className="hover:underline">Terms</Link></p>
    </div>
  );
}

function SignInPage() {
  return (
    <AuthFrame>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={`${basePath}/dashboard`} />
    </AuthFrame>
  );
}

function SignUpPage() {
  return (
    <AuthFrame>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} forceRedirectUrl={`${basePath}/onboarding`} />
    </AuthFrame>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in"><Redirect to="/dashboard" /></Show>
      <Show when="signed-out"><Home /></Show>
    </>
  );
}

function protect(Page: ComponentType, shell = true) {
  return function Protected() {
    return (
      <>
        <Show when="signed-in">{shell ? <AppShell><Page /></AppShell> : <Page />}</Show>
        <Show when="signed-out"><Redirect to="/" /></Show>
      </>
    );
  };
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
const POnboarding = protect(Onboarding, false);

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
