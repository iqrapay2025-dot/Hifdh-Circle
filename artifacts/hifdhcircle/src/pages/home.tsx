import { Link } from 'wouter';
import { ArrowRight, BookOpen, CalendarRange, ExternalLink, Lock, RefreshCcw, ShieldCheck, Users } from 'lucide-react';
import { Wordmark, StarMotif } from '@/components/brand';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

const LOOP = [
  { n: '01', title: 'Set a gentle pace', body: 'Choose a surah and a range, how many ayahs a day, and which days you study. HifdhCircle lays out the tasks for you.', icon: CalendarRange },
  { n: '02', title: 'Listen, read, recite', body: 'Open each day’s portion in the reader with the source text, a translation and verse-by-verse audio you can replay.', icon: BookOpen },
  { n: '03', title: 'Mark it memorised', body: 'When a portion is secure, mark it complete. It moves into your revision queue the same day.', icon: ShieldCheck },
  { n: '04', title: 'Revise honestly', body: 'Rate each recitation strong, needs practice or weak. Weak passages return tomorrow first. Strong ones wait a little longer each time.', icon: RefreshCcw },
];

export default function Home() {
  return (
    <div className="grain min-h-[100dvh] bg-background text-foreground">
      {/* nav */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Wordmark />
          <nav className="flex items-center gap-2">
            <a href="#how" className="hidden rounded-full px-4 py-2 text-sm text-muted-foreground hover:text-foreground md:inline">How it works</a>
            <a href="#circles" className="hidden rounded-full px-4 py-2 text-sm text-muted-foreground hover:text-foreground md:inline">Circles</a>
            <Link href="/sign-in" className="press rounded-full px-4 py-2 text-sm font-semibold hover:bg-muted" data-testid="link-sign-in">Sign in</Link>
            <Link href="/sign-up" className="press rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-95" data-testid="link-sign-up-nav">Start free</Link>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden pt-28 md:pt-36">
        <div className="lattice-ink pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 pb-20 md:grid-cols-[1.1fr_0.9fr] md:px-10 md:pb-28">
          <div className="flex flex-col justify-center">
            <p className="rise mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-[hsl(var(--dawn)/0.4)] bg-[hsl(var(--dawn-soft)/0.5)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[hsl(26_70%_32%)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--dawn))] breathe" /> A Quran memorisation companion
            </p>
            <h1 className="rise rise-1 font-display text-[clamp(2.8rem,7vw,5.6rem)] font-light leading-[0.98] tracking-tight">
              Memorise together.<br />
              <em className="font-normal not-italic text-primary">Retain</em> what<br className="hidden md:block" /> you learn.
            </h1>
            <p className="rise rise-2 mt-7 max-w-lg text-lg leading-relaxed text-muted-foreground">
              A quiet place to plan your hifdh, revise on a rhythm that keeps passages close, and walk alongside a small circle of people you trust. Not a race through verses.
            </p>
            <div className="rise rise-3 mt-9 flex flex-wrap items-center gap-3">
              <Link href="/sign-up" className="press group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-semibold text-primary-foreground shadow-md" data-testid="button-hero-start">
                Begin your plan <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/sign-in" className="press rounded-full border border-border bg-card px-6 py-3.5 text-[15px] font-semibold hover:bg-muted" data-testid="button-hero-signin">
                I already have an account
              </Link>
            </div>
            <p className="rise rise-4 mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="h-3.5 w-3.5" /> Your progress is private unless you choose to share it with a circle.
            </p>
          </div>

          <div className="rise rise-2 relative">
            <StarMotif className="spin-slow pointer-events-none absolute -left-16 -top-12 h-64 w-64 text-[hsl(var(--dawn)/0.4)]" />
            <div className="relative overflow-hidden rounded-[2rem] rounded-t-[12rem] border border-card-border shadow-2xl">
              <img src={`${basePath}/images/dawn-window.jpg`} alt="Dawn light through a lattice window onto a book stand" className="aspect-[4/5] w-full object-cover" />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-card/90 p-4 shadow-lg backdrop-blur">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">How a day looks</p>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between"><span>New portion from your plan</span><span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">memorise</span></div>
                  <div className="flex items-center justify-between"><span>Passages due for revision</span><span className="rounded-full bg-[hsl(var(--sage)/0.14)] px-2 py-0.5 text-xs font-semibold text-[hsl(var(--sage))]">revise</span></div>
                  <div className="flex items-center justify-between"><span>Your circle’s weekly goal</span><span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">together</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* principle band */}
      <section className="bg-sidebar text-sidebar-foreground">
        <div className="relative mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
          <div className="lattice pointer-events-none absolute inset-0 opacity-30" />
          <div className="relative grid gap-10 md:grid-cols-[0.8fr_1.2fr]">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-sidebar-primary">The principle</p>
            <div>
              <p className="font-display text-3xl font-light leading-snug md:text-5xl">
                Memorising a page is the beginning. <span className="text-sidebar-primary">Keeping it</span> is the work.
              </p>
              <p className="mt-6 max-w-xl text-sidebar-foreground/70">
                Most of what slips away does so quietly, between lessons. HifdhCircle puts revision on equal footing with new memorisation, so the passages you worked for stay within reach.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="mx-auto max-w-7xl px-5 py-24 md:px-10">
        <div className="mb-14 max-w-2xl">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-[hsl(26_70%_38%)]">How it works</p>
          <h2 className="font-display text-4xl font-medium tracking-tight md:text-5xl">A daily loop that rewards consistency over speed.</h2>
        </div>
        <ol className="grid gap-px overflow-hidden rounded-3xl border border-border bg-border md:grid-cols-2">
          {LOOP.map(({ n, title, body, icon: Icon }) => (
            <li key={n} className="group relative bg-card p-8 transition-colors hover:bg-[hsl(var(--dawn-soft)/0.35)] md:p-10">
              <div className="flex items-start justify-between">
                <span className="font-display text-5xl font-light text-[hsl(var(--dawn))]">{n}</span>
                <Icon className="h-6 w-6 text-primary transition-transform group-hover:-rotate-6 group-hover:scale-110" />
              </div>
              <h3 className="mt-6 font-display text-2xl font-medium">{title}</h3>
              <p className="mt-2 max-w-md leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* revision rhythm */}
      <section className="border-y border-border bg-[hsl(var(--dawn-soft)/0.3)]">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-2 md:px-10">
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-[hsl(26_70%_38%)]">Revision rhythm</p>
            <h2 className="font-display text-4xl font-medium tracking-tight">Spacing you can see, and change.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
              By default a passage returns the same day, then after 1, 3, 7, 14 and 30 days. You can set your own intervals in settings. It is a study aid, not a measure of anyone’s memory or a ruling on how hifdh should be done. Your teacher’s guidance comes first.
            </p>
          </div>
          <div className="flex flex-col justify-center">
            <div className="relative flex items-end justify-between gap-2">
              {[0, 1, 3, 7, 14, 30].map((d, i) => (
                <div key={d} className="flex flex-1 flex-col items-center gap-3">
                  <div className="w-full rounded-t-xl bg-primary/85 transition-transform hover:-translate-y-1" style={{ height: `${36 + i * 26}px`, opacity: 0.35 + i * 0.13 }} />
                  <span className="font-mono text-xs text-muted-foreground">{d === 0 ? 'same day' : `+${d}d`}</span>
                </div>
              ))}
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-card p-3"><span className="mb-1 block h-1.5 w-6 rounded-full bg-[hsl(var(--sage))]" />Strong moves the interval forward.</div>
              <div className="rounded-xl bg-card p-3"><span className="mb-1 block h-1.5 w-6 rounded-full bg-[hsl(var(--dawn))]" />Needs practice returns tomorrow.</div>
              <div className="rounded-xl bg-card p-3"><span className="mb-1 block h-1.5 w-6 rounded-full bg-[hsl(var(--rose))]" />Weak returns tomorrow, first.</div>
            </div>
          </div>
        </div>
      </section>

      {/* circles */}
      <section id="circles" className="mx-auto max-w-7xl px-5 py-24 md:px-10">
        <div className="grid gap-12 md:grid-cols-[1fr_1fr] md:items-center">
          <div className="relative order-2 md:order-1">
            <div className="relative mx-auto aspect-square max-w-md">
              <StarMotif className="absolute inset-0 h-full w-full text-[hsl(var(--primary)/0.25)]" />
              {[0, 1, 2, 3, 4].map((i) => {
                const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
                return (
                  <div key={i} className="absolute grid h-14 w-14 place-items-center rounded-full border-4 border-background bg-primary font-display text-lg text-primary-foreground shadow-md"
                    style={{ left: `calc(50% + ${Math.cos(a) * 38}% - 28px)`, top: `calc(50% + ${Math.sin(a) * 38}% - 28px)`, background: i % 2 ? 'hsl(var(--dawn))' : undefined, color: i % 2 ? 'hsl(var(--ink))' : undefined }}>
                    <Users className="h-5 w-5" />
                  </div>
                );
              })}
              <div className="absolute left-1/2 top-1/2 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card text-center shadow-lg">
                <span className="font-display text-sm leading-tight">weekly<br />goal</span>
              </div>
            </div>
          </div>
          <div className="order-1 md:order-2">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-[hsl(26_70%_38%)]">Private circles</p>
            <h2 className="font-display text-4xl font-medium tracking-tight md:text-5xl">Small, invite-only, and on your terms.</h2>
            <ul className="mt-8 space-y-5">
              {[
                ['Invite by code', 'Circle owners share a private code. They can rotate it at any time to close the door.'],
                ['Sharing is opt-in', 'Members choose, per circle, whether their memorised ayahs and weekly reviews are visible.'],
                ['A shared weekly target', 'Agree on a goal together, whether that is a family, a study group, or two friends.'],
              ].map(([t, b]) => (
                <li key={t} className="flex gap-4">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-[hsl(var(--dawn))]" />
                  <div><p className="font-semibold">{t}</p><p className="text-muted-foreground">{b}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* source */}
      <section className="mx-auto max-w-7xl px-5 pb-24 md:px-10">
        <div className="grid gap-8 rounded-3xl border border-border bg-card p-8 md:grid-cols-[auto_1fr] md:p-12">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary"><BookOpen className="h-6 w-6 text-primary" /></div>
          <div>
            <h2 className="font-display text-3xl font-medium">Where the text comes from</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
              Arabic text, translation (M. A. S. Abdel Haleem) and recitation audio (Mishary Rashid Alafasy) in the reader are fetched from quran.ai, with Quran Foundation data, through our server and displayed exactly as returned, read-only. HifdhCircle never types or edits Quran text itself. If something looks wrong, every passage has a report action so it can be checked.
              We are also following the Quranic Universal Library (QUL) API, whose documentation currently says it is coming soon. It is not connected today.
            </p>
            <a href="https://qul.tarteel.ai/" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline" data-testid="link-qul">
              About QUL <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* final cta */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="lattice pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 py-20 md:flex-row md:items-center md:justify-between md:px-10">
          <h2 className="max-w-2xl font-display text-4xl font-light leading-tight md:text-5xl">Start with a few ayahs. Keep them for good.</h2>
          <Link href="/sign-up" className="press group inline-flex items-center gap-2 rounded-full bg-[hsl(var(--dawn))] px-7 py-4 font-semibold text-[hsl(var(--ink))] shadow-lg" data-testid="button-footer-start">
            Create your account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-10">
        <Wordmark />
        <p className="flex gap-5"><span>Memorise together. Retain what you learn.</span><Link href="/privacy" className="hover:text-foreground" data-testid="link-privacy">Privacy</Link><Link href="/terms" className="hover:text-foreground" data-testid="link-terms">Terms</Link></p>
      </footer>
    </div>
  );
}
