"use client";

import { useEffect } from "react";

/**
 * Removes the #fragment from the address bar without reloading.
 *
 * Supabase reports failed email links (expired, already used) in the URL fragment, e.g.
 * `#error=access_denied&error_description=...`. A redirect without its own fragment keeps the
 * old one, so it would follow the user to /auth/error. We never read or show it; this just
 * wipes it so raw error text isn't left in the URL (or copied when the link is shared).
 */
export function ClearUrlFragment() {
  useEffect(() => {
    if (window.location.hash) {
      const { pathname, search } = window.location;
      window.history.replaceState(window.history.state, "", pathname + search);
    }
  }, []);

  return null;
}
