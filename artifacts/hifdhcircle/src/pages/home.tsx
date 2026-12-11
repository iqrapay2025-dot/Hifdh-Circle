import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'wouter';
import { ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarRange, ExternalLink, FileText, KeyRound, Lock, MessageSquareText, Mic, RefreshCcw, ShieldCheck, Users } from 'lucide-react';
import { Wordmark } from '@/components/brand';
import { TestimonialsSection } from '@/components/testimonials-section';
import { cn } from '@/lib/utils';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const img = (n: string) => `${basePath}/images/${n}`;

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={cn('reveal', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em]', dark ? 'border-[hsl(var(--cream)/0.2)] text-[hsl(var(--cream)/0.8)]' : 'border-[hsl(var(--forest)/0.2)] text-[hsl(var(--forest-2))]')}>
      <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--lime))]" />{children}
    </span>
  );
}

const LOOP = [
  { n: '01', title: 'Set a pace you can keep', body: 'Choose a Surah and plan by Ayah range or standard Mushaf pages. Set your daily target and study days, then see honestly when the last session lands.', icon: CalendarRange },
  { n: '02', title: 'Listen, read, recite', body: 'Read by Ayah or grouped by Madani Mushaf page, with source Arabic, translation and verse-by-verse audio you can replay.', icon: BookOpen },
  { n: '03', title: 'Mark it memorised', body: 'When a portion feels secure, mark it complete. It joins your revision queue the same day.', icon: ShieldCheck },
  { n: '04', title: 'Revise honestly', body: 'Rate each recitation strong, needs practice or weak. Weak passages come back first. Strong ones wait a little longer.', icon: RefreshCcw },
];

const PILLARS = ['Revision before new pages', 'Private by default', 'No leaderboards', 'Your teacher comes first', 'Exact source text', 'Your own rhythm'];

const REVIEW_FEATURES = [
  { icon: KeyRound, title: 'A private invitation', body: 'Unused codes expire after 7 days. You choose the reviewer; qualifications are not verified.' },
  { icon: MessageSquareText, title: 'Notes for this passage', body: 'Notes on the shared passage are visible to you and its accepted assessor.' },
  { icon: Mic, title: 'Optional audio or a session', body: 'Attach a recording to the passage or arrange a review session for later.' },
  { icon: FileText, title: 'A weekly review you can keep', body: 'Assessors use only active shared passages. Drafts stay private until published; then you can print or save a PDF.' },
  { icon: Bell, title: 'In-app notices', body: 'Assessors are notified when notes or audio arrive; learners when feedback, weekly reviews, or review sessions arrive.' },
  { icon: Lock, title: 'Your private history stays yours', body: 'Personal revision notes and full history stay private. Revoke assessor access at any time.' },
];

export default function Home() {
  return (
    <main className="grain min-h-[100dvh] overflow-x-clip bg-background text-foreground">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-[hsl(var(--lime))] focus:px-4 focus:py-2 focus:font-semibold focus:text-[hsl(var(--forest))]">Skip to content</a>

      {/* HERO: rounded image stage like an editorial cover */}
      <section className="p-3 md:p-4">
        <div className="relative overflow-hidden rounded-[2rem] bg-[hsl(var(--forest))] text-[hsl(var(--cream))] md:rounded-[2.5rem]">
          <img src={img('hero-study.jpg')} width={1024} height={1024} fetchPriority="high" decoding="async" alt="A Muslim learner wearing a hijab studying beside a window" className="absolute inset-0 h-full w-full object-cover object-[70%_center]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[hsl(var(--forest)/0.95)] via-[hsl(var(--forest)/0.7)] to-[hsl(var(--forest)/0.1)]" />
          <header className="relative z-10 flex items-center justify-between px-5 py-5 md:px-10">
            <Wordmark light iconOnly />
            <nav className="flex items-center gap-1 md:gap-2" aria-label="Main">
              <a href="#how" className="hidden rounded-full px-4 py-2 text-sm text-[hsl(var(--cream)/0.8)] hover:text-[hsl(var(--cream))] md:inline">How it works</a>
              <a href="#circles" className="hidden rounded-full px-4 py-2 text-sm text-[hsl(var(--cream)/0.8)] hover:text-[hsl(var(--cream))] md:inline">Circles</a>
              <a href="#feedback" className="hidden rounded-full px-4 py-2 text-sm text-[hsl(var(--cream)/0.8)] hover:text-[hsl(var(--cream))] lg:inline">Feedback</a>
              <Link href="/sign-in" className="press rounded-full px-4 py-2 text-sm font-semibold hover:bg-[hsl(var(--cream)/0.1)]" data-testid="link-sign-in">Sign in</Link>
              <Link href="/sign-up" className="press rounded-full bg-[hsl(var(--lime))] px-4 py-2 text-sm font-bold text-[hsl(var(--forest))]" data-testid="link-sign-up-nav">Start free</Link>
            </nav>
          </header>

          <div id="content" className="relative z-10 grid gap-10 px-5 pb-8 pt-16 md:px-10 md:pb-10 md:pt-24 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="rise"><Eyebrow dark>A Qur&rsquo;an memorisation companion</Eyebrow></p>
              <h1 className="rise rise-1 mt-6 max-w-3xl font-display text-[clamp(2.7rem,7.2vw,6rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
                Memorise the Qur&rsquo;an.<br /><span className="text-[hsl(var(--lime))]">Keep</span> what you learn.
              </h1>
              <p className="rise rise-2 mt-6 max-w-lg text-lg leading-relaxed text-[hsl(var(--cream)/0.8)]">
                Qur&rsquo;an learners often juggle new memorisation, Muraja&rsquo;ah, and feedback, leaving the next practice step unclear. HifdhCircle connects planning, review, and a trusted circle in one private routine—not a race through verses.
              </p>
              <div className="rise rise-3 mt-9 flex flex-wrap items-center gap-3">
                <Link href="/sign-up" className="press group inline-flex items-center gap-3 rounded-full bg-[hsl(var(--lime))] py-2 pl-6 pr-2 text-[15px] font-bold text-[hsl(var(--forest))]" data-testid="button-hero-start">
                  Begin your plan <span className="grid h-9 w-9 place-items-center rounded-full bg-[hsl(var(--forest))] text-[hsl(var(--lime))] transition-transform group-hover:rotate-[-45deg]"><ArrowRight className="h-4 w-4" /></span>
                </Link>
                <Link href="/sign-in" className="press rounded-full border border-[hsl(var(--cream)/0.3)] px-6 py-3.5 text-[15px] font-semibold hover:bg-[hsl(var(--cream)/0.08)]" data-testid="button-hero-signin">I already have an account</Link>
              </div>
            </div>
            <div className="rise rise-4 flex items-end lg:justify-end">
              <div className="float-y w-full max-w-sm rounded-3xl bg-[hsl(var(--cream))] p-5 text-[hsl(var(--forest))] shadow-2xl">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--forest-2))]">How a day looks</p>
                <ul className="mt-4 space-y-3 text-sm">
                  <li className="flex items-center justify-between gap-3"><span>New portion from your plan</span><span className="rounded-full bg-[hsl(var(--lime))] px-2.5 py-0.5 text-xs font-bold">memorise</span></li>
                  <li className="flex items-center justify-between gap-3"><span>Passages due for revision</span><span className="rounded-full bg-[hsl(var(--forest))] px-2.5 py-0.5 text-xs font-bold text-[hsl(var(--cream))]">revise</span></li>
                  <li className="flex items-center justify-between gap-3"><span>Your circle&rsquo;s weekly goal</span><span className="rounded-full border border-[hsl(var(--forest)/0.25)] px-2.5 py-0.5 text-xs font-bold">together</span></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="relative z-10 mx-5 mb-5 flex items-center gap-2 rounded-full bg-[hsl(var(--cream)/0.1)] px-4 py-2.5 text-sm text-[hsl(var(--cream)/0.85)] backdrop-blur md:mx-10 md:mb-8 md:w-fit">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--lime))]" /> Your progress stays private unless you choose to share it.
          </div>
        </div>
      </section>

      {/* BENTO: three image-led cards */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-4 md:grid-cols-3">
          <Reveal className="flex flex-col justify-between rounded-[2rem] bg-card p-7 md:p-8">
            <div className="flex items-start justify-between"><Eyebrow>The principle</Eyebrow><ArrowUpRight className="h-5 w-5 text-[hsl(var(--forest-2))]" /></div>
            <p className="mt-8 font-display text-3xl font-semibold leading-tight tracking-tight">Memorising a page is the beginning. Keeping it is the work.</p>
            <div className="img-zoom mt-8 overflow-hidden rounded-2xl"><img src={img('revision-hands.jpg')} width={1024} height={1024} decoding="async" alt="A woman in a dark green khimar planning memorisation beside a closed green book" className="aspect-[4/3] w-full object-cover" loading="lazy" /></div>
          </Reveal>
          <Reveal delay={120} className="relative flex flex-col overflow-hidden rounded-[2rem] bg-[hsl(var(--lime))] p-7 text-[hsl(var(--forest))] md:p-8">
            <div className="img-zoom overflow-hidden rounded-2xl [clip-path:polygon(0_0,100%_0,100%_78%,72%_100%,0_100%)]"><img src={img('circle-together.jpg')} width={1024} height={1024} decoding="async" alt="Two Muslim women in hijab and a Muslim man studying together" className="aspect-square w-full object-cover" loading="lazy" /></div>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em]">Private circles</p>
            <p className="mt-2 font-display text-2xl font-semibold leading-tight">A family, a study group, or two friends. Invite-only.</p>
            <a href="#circles" className="mt-6 grid h-11 w-11 place-items-center self-end rounded-full bg-[hsl(var(--forest))] text-[hsl(var(--lime))]" aria-label="Read about circles"><ArrowRight className="h-4 w-4" /></a>
          </Reveal>
          <Reveal delay={240} className="flex flex-col justify-between rounded-[2rem] bg-card p-7 md:p-8">
            <div className="flex items-start justify-between"><Eyebrow>New</Eyebrow><ArrowUpRight className="h-5 w-5 text-[hsl(var(--forest-2))]" /></div>
            <p className="mt-8 font-display text-3xl font-semibold leading-tight tracking-tight">Share a passage with an assessor you trust.</p>
            <div className="img-zoom mt-8 overflow-hidden rounded-2xl"><img src={img('teacher-listening.jpg')} width={1024} height={1024} decoding="async" alt="A Muslim male teacher listening to an adult learner in hijab" className="aspect-[4/3] w-full object-cover" loading="lazy" /></div>
          </Reveal>
        </div>
      </section>

      {/* MARQUEE of commitments, not metrics */}
      <div className="overflow-hidden border-y border-border bg-card py-5" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-2xl font-semibold text-[hsl(var(--forest))]">
          {[...PILLARS, ...PILLARS].map((p, i) => <span key={i} className="flex items-center gap-10">{p}<span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--lime))]" aria-hidden="true" /></span>)}
        </div>
      </div>

      {/* LOOP: forest panel */}
      <section id="how" className="p-3 md:p-4">
        <div className="relative mx-auto overflow-hidden rounded-[2rem] bg-[hsl(var(--forest))] px-5 py-20 text-[hsl(var(--cream))] md:rounded-[2.5rem] md:px-10 md:py-28">
          <div className="relative mx-auto max-w-7xl">
            <Reveal className="max-w-3xl">
              <Eyebrow dark>How it works</Eyebrow>
              <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">A daily loop that rewards <span className="text-[hsl(var(--lime))]">consistency</span> over speed.</h2>
            </Reveal>
            <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {LOOP.map(({ n, title, body, icon: Icon }, i) => (
                <Reveal key={n} delay={i * 100}>
                  <li className="group h-full list-none rounded-3xl border border-[hsl(var(--cream)/0.12)] bg-[hsl(var(--cream)/0.05)] p-6 transition-colors hover:bg-[hsl(var(--cream)/0.09)]">
                    <div className="flex items-center justify-between">
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-[hsl(var(--lime))] text-[hsl(var(--forest))] transition-transform group-hover:-rotate-12"><Icon className="h-5 w-5" /></span>
                      <span className="font-mono text-sm text-[hsl(var(--cream)/0.5)]">{n}</span>
                    </div>
                    <h3 className="mt-6 font-display text-xl font-semibold">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[hsl(var(--cream)/0.7)]">{body}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* REVISION RHYTHM */}
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-2 md:px-10 md:py-32">
        <Reveal>
          <Eyebrow>Revision rhythm</Eyebrow>
          <h2 className="mt-5 font-display text-4xl font-semibold tracking-tight md:text-5xl">Spacing you can see, and change.</h2>
          <p className="mt-5 max-w-md leading-relaxed text-muted-foreground">
            By default a passage returns the same day, then after 1, 3, 7, 14 and 30 days. You can set your own intervals in settings. It is a study aid, not a measure of anyone&rsquo;s memory or a ruling on how hifdh should be done. Your teacher&rsquo;s guidance comes first.
          </p>
        </Reveal>
        <Reveal delay={150} className="flex flex-col justify-center rounded-[2rem] bg-card p-6 md:p-8">
          <div className="flex items-end justify-between gap-2">
            {[0, 1, 3, 7, 14, 30].map((d, i) => (
              <div key={d} className="flex flex-1 flex-col items-center gap-3">
                <div className="w-full rounded-t-2xl transition-transform hover:-translate-y-1" style={{ height: `${36 + i * 26}px`, background: i === 5 ? 'hsl(var(--lime))' : `hsl(var(--forest) / ${0.25 + i * 0.14})` }} />
                <span className="font-mono text-[11px] text-muted-foreground">{d === 0 ? 'same day' : `+${d}d`}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-2xl bg-muted p-3"><span className="mb-1.5 block h-1.5 w-6 rounded-full bg-[hsl(var(--sage))]" />Strong moves the interval forward.</div>
            <div className="rounded-2xl bg-muted p-3"><span className="mb-1.5 block h-1.5 w-6 rounded-full bg-[hsl(var(--lime))]" />Needs practice returns tomorrow.</div>
            <div className="rounded-2xl bg-muted p-3"><span className="mb-1.5 block h-1.5 w-6 rounded-full bg-[hsl(var(--rose))]" />Weak returns tomorrow, first.</div>
          </div>
        </Reveal>
      </section>

      {/* CIRCLES image-led */}
      <section id="circles" className="mx-auto max-w-7xl px-5 pb-24 md:px-10 md:pb-32">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <Reveal className="img-zoom relative overflow-hidden rounded-[2rem] rounded-tr-[8rem]">
            <img src={img('circle-together.jpg')} width={1024} height={1024} decoding="async" alt="Muslim women in hijab and a Muslim man studying together" className="aspect-[4/5] w-full object-cover" loading="lazy" />
            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-[hsl(var(--lime))] px-4 py-2 text-sm font-bold text-[hsl(var(--forest))]"><Users className="h-4 w-4" /> Invite-only</div>
          </Reveal>
          <Reveal delay={150}>
            <Eyebrow>Private circles</Eyebrow>
            <h2 className="mt-5 font-display text-4xl font-semibold tracking-tight md:text-5xl">Small, invite-only, and on your terms.</h2>
            <ul className="mt-8 space-y-4">
              {[
                ['Invite by code', 'Circle owners share a private code and can rotate it at any time to close the door.'],
                ['Sharing is opt-in', 'Members choose, per circle, whether their memorised ayah count and weekly reviews are visible.'],
                ['A shared weekly target', 'Agree on a goal together. No rankings, no public profiles.'],
              ].map(([t, b]) => (
                <li key={t} className="flex gap-4 rounded-2xl bg-card p-4">
                  <span className="mt-1 h-3 w-3 shrink-0 rotate-45 rounded-[2px] bg-[hsl(var(--lime))] ring-2 ring-[hsl(var(--forest))]" />
                  <div><p className="font-semibold">{t}</p><p className="text-sm text-muted-foreground">{b}</p></div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* TEACHER FEEDBACK */}
      <section id="feedback" className="p-3 md:p-4">
        <div className="mx-auto grid overflow-hidden rounded-[2rem] bg-[hsl(var(--lime))] text-[hsl(var(--forest))] md:rounded-[2.5rem] lg:grid-cols-2">
          <div className="p-7 md:p-14">
            <Eyebrow>Teacher feedback</Eyebrow>
            <h2 className="mt-5 font-display text-4xl font-semibold leading-tight tracking-tight md:text-5xl">Share a passage. Get support at your pace.</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-[hsl(var(--forest)/0.8)]">Share one memorised passage with someone you trust. Add a note or optional recording, or arrange a review session. Your assessor can listen and respond when they have time.</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {REVIEW_FEATURES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-3 rounded-2xl bg-[hsl(var(--forest)/0.08)] p-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs leading-relaxed text-[hsl(var(--forest)/0.76)]">{body}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="img-zoom relative min-h-[320px] overflow-hidden">
            <img src={img('teacher-listening.jpg')} width={1024} height={1024} decoding="async" alt="A Muslim male teacher listening to a learner in hijab" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          </div>
        </div>
      </section>

      <TestimonialsSection />

      {/* SOURCES */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-10">
        <Reveal className="grid gap-8 rounded-[2rem] border border-border bg-card p-7 md:grid-cols-[auto_1fr] md:p-12">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[hsl(var(--forest))] text-[hsl(var(--lime))]"><BookOpen className="h-6 w-6" /></div>
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">Where the text comes from</h2>
            <div className="mt-5 grid gap-4 text-sm md:grid-cols-3">
              <div className="rounded-2xl bg-muted p-4"><p className="font-semibold">Arabic text and translation</p><p className="mt-1 text-muted-foreground">From the quran.ai MCP service (Quran Foundation source), displayed exactly as returned, read-only. Translation by M. A. S. Abdel Haleem.</p></div>
              <div className="rounded-2xl bg-muted p-4"><p className="font-semibold">Recitation audio</p><p className="mt-1 text-muted-foreground">Streams from Quran.com. Choose an available reciter in the reader; the selected reciter is credited there.</p></div>
              <div className="rounded-2xl bg-muted p-4"><p className="font-semibold">Chapter metadata</p><p className="mt-1 text-muted-foreground">Surah names and verse counts from the Quranic Universal Library (QUL). Chapter metadata only.</p></div>
            </div>
            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">HifdhCircle never types, edits or generates Qur&rsquo;an text. Every passage in the reader has a report action. Learners may choose to attach an audio file to a shared passage; the app does not record through the microphone or transcribe uploads.</p>
            <a href="https://qul.tarteel.ai/" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--forest-2))] underline-offset-4 hover:underline" data-testid="link-qul">About QUL <ExternalLink className="h-3.5 w-3.5" /></a>
          </div>
        </Reveal>
      </section>

      {/* FINAL CTA */}
      <section className="px-3 pb-3 md:px-4 md:pb-4">
        <div className="relative overflow-hidden rounded-[2rem] bg-[hsl(var(--forest))] text-[hsl(var(--cream))] md:rounded-[2.5rem]">
          <div className="relative flex flex-col items-start gap-8 px-6 py-16 md:flex-row md:items-center md:justify-between md:px-14 md:py-20">
            <h2 className="max-w-2xl font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl">Start with a few ayahs. <span className="text-[hsl(var(--lime))]">Keep them.</span></h2>
            <Link href="/sign-up" className="press group inline-flex items-center gap-3 rounded-full bg-[hsl(var(--lime))] py-2 pl-6 pr-2 font-bold text-[hsl(var(--forest))]" data-testid="button-footer-start">
              Create your account <span className="grid h-10 w-10 place-items-center rounded-full bg-[hsl(var(--forest))] text-[hsl(var(--lime))] transition-transform group-hover:rotate-[-45deg]"><ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
          <footer className="relative flex flex-col gap-4 border-t border-[hsl(var(--cream)/0.12)] px-6 py-8 text-sm text-[hsl(var(--cream)/0.7)] md:flex-row md:items-center md:justify-between md:px-14">
            <Wordmark light />
            <p className="flex flex-wrap gap-5"><span>Memorise together. Keep what you learn.</span><Link href="/privacy" className="hover:text-[hsl(var(--cream))]" data-testid="link-privacy">Privacy</Link><Link href="/terms" className="hover:text-[hsl(var(--cream))]" data-testid="link-terms">Terms</Link></p>
          </footer>
        </div>
      </section>
    </main>
  );
}
