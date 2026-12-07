const INVITE_CODE_PATTERN = /^[A-Za-z0-9_-]{16,32}$/;

function normalizedBasePath(basePath: string): string {
  const path = basePath.replace(/\/+$/, "");
  return path === "/" ? "" : path;
}

function appUrl(route: string, origin: string, basePath: string): URL {
  return new URL(`${normalizedBasePath(basePath)}${route}`, origin);
}

export function isValidInviteCode(value: string | null | undefined): value is string {
  return typeof value === "string" && INVITE_CODE_PATTERN.test(value);
}

export function parseFeedbackInviteCode(search: string): string | null {
  const code = new URLSearchParams(search).get("invite");
  return isValidInviteCode(code) ? code : null;
}

export function buildFeedbackInviteUrl(code: string, origin: string, basePath: string): string {
  if (!isValidInviteCode(code)) throw new Error("The invitation code is invalid");
  const url = appUrl("/feedback", origin, basePath);
  url.searchParams.set("invite", code);
  return url.toString();
}

export function getSafeFeedbackInviteReturn(
  value: string | null,
  origin: string,
  basePath: string,
): { url: string; appPath: string } | null {
  if (!value) return null;
  try {
    const target = new URL(value, origin);
    const base = normalizedBasePath(basePath);
    const expectedPath = `${base}/feedback` || "/feedback";
    const keys = [...target.searchParams.keys()];
    const code = target.searchParams.get("invite");
    if (
      target.origin !== origin ||
      target.pathname !== expectedPath ||
      target.hash ||
      keys.length !== 1 ||
      keys[0] !== "invite" ||
      !isValidInviteCode(code)
    ) return null;

    const routePath = base ? target.pathname.slice(base.length) : target.pathname;
    return { url: target.toString(), appPath: `${routePath}${target.search}` };
  } catch {
    return null;
  }
}

export function buildOnboardingInviteUrl(
  inviteUrl: string,
  origin: string,
  basePath: string,
): string {
  const invite = getSafeFeedbackInviteReturn(inviteUrl, origin, basePath);
  if (!invite) throw new Error("The invitation return address is invalid");
  const onboarding = appUrl("/onboarding", origin, basePath);
  onboarding.searchParams.set("returnTo", invite.url);
  return onboarding.toString();
}
