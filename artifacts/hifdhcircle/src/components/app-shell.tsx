import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { useClerk, useUser } from '@clerk/react';
import { BookOpen, CalendarRange, LayoutGrid, LineChart, LogOut, Menu, RefreshCcw, Settings, Users, X } from 'lucide-react';
import { useGetLearning } from '@workspace/api-client-react';
import { Wordmark } from '@/components/brand';
import { isDue } from '@/lib/hifdh';
import { cn } from '@/lib/utils';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

const NAV = [
  { href: '/dashboard', label: 'Today', icon: LayoutGrid },
  { href: '/plans', label: 'Plans', icon: CalendarRange },
  { href: '/quran', label: 'Reader', icon: BookOpen },
  { href: '/revision', label: 'Revision', icon: RefreshCcw },
  { href: '/progress', label: 'Progress', icon: LineChart },
  { href: '/circles', label: 'Circles', icon: Users },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const { signOut } = useClerk();
  const { user } = useUser();
  const { data } = useGetLearning();
  const dueCount = (data?.revisions ?? []).filter((r) => isDue(r.dueAt)).length;
  const name = data?.profile.displayName || user?.firstName || 'Learner';

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = location === href || location.startsWith(href + '/');
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            data-testid={`link-nav-${label.toLowerCase()}`}
            className={cn(
              'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors',
              active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
            )}
          >
            <span className={cn('absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-sidebar-primary transition-opacity', active ? 'opacity-100' : 'opacity-0')} />
            <Icon className={cn('h-[18px] w-[18px] transition-transform group-hover:scale-110', active && 'text-sidebar-primary')} />
            {label}
            {label === 'Revision' && dueCount > 0 && (
              <span className="ml-auto rounded-full bg-sidebar-primary px-2 py-0.5 font-mono text-[11px] text-sidebar-primary-foreground pop" data-testid="badge-due-count">{dueCount}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-6 border-t border-sidebar-border pt-4">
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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar p-5 md:flex">
        <div className="lattice pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative mb-8 px-1"><Link href="/dashboard"><Wordmark light /></Link></div>
        <div className="relative flex flex-1 flex-col">{nav}{footer}</div>
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/dashboard"><Wordmark /></Link>
        <button onClick={() => setOpen(true)} className="press rounded-lg p-2" aria-label="Open menu" data-testid="button-open-menu"><Menu className="h-5 w-5" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-[hsl(var(--ink)/0.5)] animate-in fade-in" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-sidebar p-5 animate-in slide-in-from-left duration-300">
            <div className="mb-8 flex items-center justify-between">
              <Wordmark light />
              <button onClick={() => setOpen(false)} className="text-sidebar-foreground" aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}

      <main className="md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">{children}</div>
      </main>
    </div>
  );
}
