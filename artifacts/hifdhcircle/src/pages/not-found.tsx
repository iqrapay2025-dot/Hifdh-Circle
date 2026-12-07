import { Link } from 'wouter';
export default function NotFound() {
  return (
    <div className="grain flex min-h-[100dvh] flex-col items-center justify-center bg-background px-5 text-center">
      <h1 className="mt-6 font-display text-5xl font-light">This page is not here.</h1>
      <p className="mt-3 text-muted-foreground">The link may be incomplete, or the page has moved.</p>
      <Link href="/" className="press mt-8 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground" data-testid="link-home">Return home</Link>
    </div>
  );
}
