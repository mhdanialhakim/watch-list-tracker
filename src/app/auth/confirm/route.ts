import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { z } from "zod";

import { safeRedirectPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

// The link in the "Confirm signup" email ends up here, in one of two shapes:
//
// 1. PKCE (the DEFAULT email template, {{ .ConfirmationURL }}):
//      Supabase verifies the link itself, then redirects to /auth/confirm?code=<one-time code>
//    We trade the code for a session with exchangeCodeForSession(). That also needs the "code
//    verifier" cookie set during signup, so it only works in the browser that signed up.
//
// 2. token_hash (a CUSTOM template, needs custom SMTP):
//      /auth/confirm?token_hash=<hash>&type=email
//    verifyOtp() confirms the email and creates the session in one step, on any device.
//
// A Route Handler (route.ts) is a plain HTTP endpoint: no page, just code that answers a request.
// It's in the proxy's public allow-list, because the person clicking isn't logged in yet.
// Either way, success sets the session cookies (via createClient's cookie adapter).

const codeParamsSchema = z.object({ code: z.string().min(1).max(512) });

const tokenHashParamsSchema = z.object({
  token_hash: z.string().min(1).max(512),
  // Only the signup-confirmation types. Anything else (recovery, invite, ...) isn't a flow we
  // support yet, so it goes to the error page instead of being verified here.
  type: z.enum(["email", "signup"] satisfies EmailOtpType[]),
});

/** Confirms the email from whichever params the link carries. Returns true when logged in. */
async function confirmEmail(searchParams: URLSearchParams): Promise<boolean> {
  const code = codeParamsSchema.safeParse({ code: searchParams.get("code") });
  const tokenHash = tokenHashParamsSchema.safeParse({
    token_hash: searchParams.get("token_hash"),
    type: searchParams.get("type"),
  });

  let error: Error | null;
  if (code.success) {
    const supabase = await createClient();
    ({ error } = await supabase.auth.exchangeCodeForSession(code.data.code));
  } else if (tokenHash.success) {
    const supabase = await createClient();
    ({ error } = await supabase.auth.verifyOtp(tokenHash.data));
  } else {
    // Expired / already-used links arrive with neither: Supabase puts its error details in the
    // URL #fragment, which browsers never send to the server. Straight to the error page.
    return false;
  }

  if (error) console.error("[auth] confirm:", error); // full details for us, never the browser
  return !error;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;

  // redirect() throws to do its job, so it stays outside any try/catch.
  if (await confirmEmail(searchParams)) {
    // `next` is untrusted (anyone can edit the link): only a same-site relative path is used.
    redirect(safeRedirectPath(searchParams.get("next"), origin));
  }

  // Plain path, no query string: the error page gets no details to show.
  redirect("/auth/error");
}
