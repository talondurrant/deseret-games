/**
 * Where to send a reader after signing in. Only same-site paths are allowed,
 * so a crafted `?next=https://evil.example` can't turn sign-in into a redirect.
 */
export function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  return next;
}
