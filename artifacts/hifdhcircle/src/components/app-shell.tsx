import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { useClerk, useUser } from '@clerk/react';
import { BookOpen, CalendarRange, ClipboardList, LayoutGrid, LineChart, LogOut, Menu, MessageSquareText, RefreshCcw, Settings, Users, X, CalendarClock, Bell, ScrollText } from 'lucide-react';
import { getGetNotificationsQueryKey, useGetAdminAccess, useGetLearning, useGetNotifications } from '@workspace/api-client-react';
import { Wordmark } from '@/components/brand';
import { isDue, safeTz } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

const NAV = [
  { href: '/dashboard', label: 'Today', icon: LayoutGrid },
  { href: '/plans', label: 'Plans', icon: CalendarRange },
  { href: '/quran', label: 'Reader', icon: BookOpen },
  { href: '/revision', label: 'Revision', icon: RefreshCcw },
  { href: '/progress', label: 'Progress', icon: LineChart },
  { href: '/feedback', label: 'Feedback', icon: MessageSquareText },
  { href: '/weekly-reviews', label: 'Weekly reviews', icon: ScrollText },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/sessions', label: 'Sessions', icon: CalendarClock },
  { href: '/circles', label: 'Circles', icon: Users },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const { signOut } = useClerk();
  const { user } = useUser();
  const { data } = useGetLearning();
  const { data: adminAccess } = useGetAdminAccess();
  const { data: notifications } = useGetNotifications({
    query: { queryKey: getGetNotificationsQueryKey(), refetchInterval: 30_000, refetchOnWindowFocus: true },
  });
  const dueCount = (data?.revisions ?? []).filter((r) => isDue(r.dueAt, safeTz(data?.profile.timezone))).length;
  const name = data?.profile.displayName || user?.firstName || 'Learner';
  const navItems = adminAccess?.isAdmin
    ? [...NAV.slice(0, -1), { href: '/admin/reports', label: 'Report review', icon: ClipboardList }, NAV[NAV.length - 1]]
    : NAV;

  const nav = (
    <nav aria-label="Primary" className="sidebar-scroll -mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-1 pb-2">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = location === href || location.startsWith(href + '/');
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            data-testid={`link-nav-${label.toLowerCase()}`}
            className={cn(
              'group relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors',
              active ? 'bg-sidebar-primary text-sidebar-primary-foreground font-semibold' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
            )}
          >
            <span className={cn('absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-sidebar-primary transition-opacity', active ? 'opacity-100' : 'opacity-0')} />
            <Icon className="h-[18px] w-[18px] transition-transform group-hover:scale-110" />
            {label}
            {label === 'Revision' && dueCount > 0 && (
              <span className="ml-auto rounded-full bg-sidebar-primary px-2 py-0.5 font-mono text-[11px] text-sidebar-primary-foreground pop ring-2 ring-sidebar" data-testid="badge-due-count">{dueCount}</span>
            )}
            {label === 'Notifications' && (notifications?.unreadCount ?? 0) > 0 && (
              <span className="ml-auto rounded-full bg-sidebar-primary px-2 py-0.5 font-mono text-[11px] text-sidebar-primary-foreground pop ring-2 ring-sidebar" data-testid="badge-unread-notifications">{notifications?.unreadCount}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-4 shrink-0 border-t border-sidebar-border pt-4">
      <div className="mb-3 flex items-center gap-3 px-1">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-sidebar-primary font-display text-sm font-semibold text-sidebar-primary-foreground">
          {name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-sidebar-foreground" data-testid="text-sidebar-name">{name}</p>
          <p className="truncate text-xs text-sidebar-foreground/55">{user?.primaryEmailAddress?.emailAddress}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => signOut({ redirectUrl: basePath || '/' })}
        className="press flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
        data-testid="button-logout-sidebar"
      >
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );

  return (
    <div className="grain min-h-[100dvh] bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-[hsl(var(--lime))] focus:px-4 focus:py-2 focus:font-semibold focus:text-[hsl(var(--forest))]">Skip to content</a>
      <aside className="fixed inset-y-3 left-3 z-30 hidden w-60 flex-col overflow-hidden rounded-[1.75rem] bg-sidebar p-5 md:flex">
        <div className="relative mb-5 shrink-0 px-1"><Link href="/dashboard" aria-label="HifdhCircle home"><Wordmark light iconOnly /></Link></div>
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">{nav}{footer}</div>
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/dashboard" aria-label="HifdhCircle home"><Wordmark iconOnly /></Link>
        <button onClick={() => setOpen(true)} className="press rounded-full bg-[hsl(var(--forest))] p-2.5 text-[hsl(var(--cream))]" aria-expanded={open} aria-label="Open menu" data-testid="button-open-menu"><Menu className="h-5 w-5" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-[hsl(var(--ink)/0.5)] animate-in fade-in" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col overflow-hidden bg-sidebar p-5 animate-in slide-in-from-left duration-300">
            <div className="mb-5 flex shrink-0 items-center justify-between">
              <Wordmark light iconOnly />
              <button onClick={() => setOpen(false)} className="rounded-full p-2 text-sidebar-foreground hover:bg-sidebar-accent" aria-label="Close menu" data-testid="button-close-menu"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{nav}{footer}</div>
          </aside>
        </div>
      )}

      <main id="main" tabIndex={-1} className="md:pl-[16.5rem] focus:outline-none">
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">{children}</div>
      </main>
    </div>
  );
}
