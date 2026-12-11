import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { Wordmark } from '@/components/brand';

function LegalShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grain min-h-[100dvh] bg-background">
      <div className="mx-auto max-w-3xl px-5 py-10 md:py-16">
        <div className="flex items-center justify-between"><Link href="/"><Wordmark /></Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" data-testid="link-legal-home"><ArrowLeft className="h-4 w-4" /> Home</Link></div>
        <p className="mt-12 font-mono text-[11px] uppercase tracking-[0.22em] text-[hsl(var(--forest-2))]">Early version disclosure</p>
        <h1 className="mt-2 font-display text-5xl font-light">{title}</h1>
        <div className="prose prose-stone mt-10 max-w-none prose-headings:font-display prose-headings:font-medium prose-a:text-primary">{children}</div>
        <div className="mt-12 flex gap-5 border-t border-border pt-6 text-sm"><Link href="/privacy" className="text-primary hover:underline">Privacy</Link><Link href="/terms" className="text-primary hover:underline">Terms</Link></div>
      </div>
    </main>
  );
}

const SourceCredit = () => (
  <>
    <h2>Quran text, translation and audio</h2>
    <p>Arabic text and translation are fetched by our server from the quran.ai MCP service (Quran Foundation source) and displayed exactly as returned, read-only. Recitation audio is played directly from Quran.com; choose from the available reciters in the reader, where the active reciter is named. The English translation is by M. A. S. Abdel Haleem. HifdhCircle does not type, edit or generate Quran text, and no AI-generated text is presented as Quran or translation. If something looks wrong, use the report action in the reader.</p>
    <p>Chapter metadata (surah names and verse counts) comes from the Quranic Universal Library (QUL). This is limited to chapter metadata and is not a full QUL integration.</p>
  </>
);

export function Privacy() {
  return (
    <LegalShell title="Privacy">
      <p>HifdhCircle is an early, minimum viable version. This page describes plainly what it does with your information today.</p>
      <h2>Sign-in</h2>
      <p>Accounts are handled by a managed sign-in provider (Clerk). It processes your email address and any social sign-in you choose, and sets session cookies so the app knows it is you. We do not see your password.</p>
      <h2>Learning records</h2>
      <p>Your profile (display name, timezone, study days, review intervals), plans, completed sessions, revision outcomes and any notes you add are stored on our server so they are available across your devices.</p>
      <h2>Circles</h2>
      <p>Circles are private and invite-only. Other members see your display name. Your progress summary (memorised ayah count and reviews this week) is shown only in circles where you have switched sharing on. It is off by default and you can turn it off at any time.</p>
      <h2>Teacher feedback</h2>
      <p>If you create a feedback invitation, the person who accepts it sees only that passage's surah and ayah range, your display name, any message you chose to write, an audio file you chose to attach to that passage, learner passage notes you add to that share, and comments on that share. Passage notes are visible to you and the accepted assessor; they are separate from your private revision notes. The assessor does not see your other notes, full history, email, plans or circles. Recordings are stored privately and are playable only by you and the accepted reviewer. You can remove a recording or revoke reviewer access at any time; revoking blocks future reviewer playback and access to reports that include the revoked passage. You keep comments and published reports already written. Codes work once and expire after 7 days if unused. HifdhCircle does not verify reviewers' qualifications.</p>
      <h2>Weekly assessor reviews</h2>
      <p>An assessor may prepare a private draft from passages you have actively shared with them. Only the selected shared passages and the assessor's review appear in a published weekly review. You can read published reviews and print or save a copy as PDF. Drafts remain private to the assessor. HifdhCircle sends in-app notices when assessor feedback or a weekly review is shared, when a passage note or recording is added, or when a review session is proposed; these notices are not emails.</p>
      <h2>Scheduled reviews</h2>
      <p>You may propose a one-to-one review with an accepted reviewer or a class with your current circle members. Session details are visible only to the invited participants, and each recipient chooses whether to confirm. Sessions do not send email or calendar invitations. Scheduling does not expose circle members' progress.</p>
      <h2>Issue reports</h2>
      <p>If you report a problem with a passage, the reference and message you write are stored so they can be reviewed.</p>
      <SourceCredit />
      <h2>What we do not do</h2>
      <p>We do not sell your data, show advertising, record through your microphone, transcribe or grade recitations, or generate Qur’anic text. Audio is uploaded only when you choose a file and attach it to a single passage.</p>
    </LegalShell>
  );
}

export function Terms() {
  return (
    <LegalShell title="Terms">
      <p>HifdhCircle is offered as an early, minimum viable version. Features may change and the service may be interrupted while it develops.</p>
      <h2>What it is</h2>
      <p>A personal study aid for planning Qur'an memorisation, scheduling revision, studying with a small private circle, sharing selected passages with an assessor, optionally attaching passage notes or a recording, reading weekly assessor reviews, and arranging review sessions with accepted invitees.</p>
      <h2>What it is not</h2>
      <p>Review intervals are adjustable defaults you can change in settings. They are not religious guidance, and your self-rated outcomes are not an objective measure of retention. Your teacher’s guidance comes first.</p>
      <SourceCredit />
      <h2>Your conduct in circles</h2>
      <p>Only invite people you know, keep invite codes private, and treat other members with respect. Circle hosts can remove members and rotate invite codes.</p>
      <h2>No warranty</h2>
      <p>The service is provided as is. Keep your own notes for anything you cannot afford to lose.</p>
    </LegalShell>
  );
}
