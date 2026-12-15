/** Where users go after logging in or confirming their email when no valid `next` is given. */
export const DEFAULT_AFTER_AUTH = "/dashboard";

/**
 * Turns an untrusted redirect target (e.g. a `?next=` query param) into a safe RELATIVE path on
 * our own site. Anyone can edit a link, so without this check `?next=https://evil.example` would
 * send a freshly logged-in user to another site (an "open redirect").
 *
 * Accepts `/entries?page=2` and same-site absolute URLs (a custom email template may send
 * `next={{ .RedirectTo }}`, which is a full URL); returns only the path + query. Rejects other
 * hosts, non-http(s) schemes (`javascript:`), and protocol-relative tricks (`//evil`, `/\evil`).
 */
export function safeRedirectPath(next: string | null | undefined, origin: string): string {
  if (!next) return DEFAULT_AFTER_AUTH;

  const base = new URL(origin);
  const target = URL.parse(next, base);
  if (
    !target ||
    !["http:", "https:"].includes(target.protocol) ||
    // `//evil` and `/\evil` both parse as host "evil", so this catches them too.
    target.host !== base.host ||
    // Belt and braces: a path like `/.//evil` must never reach a redirect.
    target.pathname.startsWith("//")
  ) {
    return DEFAULT_AFTER_AUTH;
  }

  // Never send people back into the confirm route itself (it would just fail a second time).
  if (target.pathname.startsWith("/auth/")) return DEFAULT_AFTER_AUTH;

  return target.pathname + target.search;
}
