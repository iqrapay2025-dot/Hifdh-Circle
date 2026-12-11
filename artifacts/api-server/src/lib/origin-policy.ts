const trustedMutationOrigins = new Set(["https://hifdh-circle.vercel.app"]);

export function isAllowedMutationOrigin(origin: string | undefined, host: string | undefined) {
  if (!origin) return true;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host || trustedMutationOrigins.has(parsedOrigin.origin);
  } catch {
    return false;
  }
}
