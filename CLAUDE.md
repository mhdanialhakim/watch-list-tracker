@AGENTS.md

# Watch List Tracker

Personal watch-history tracker (anime, movies, TV shows, anything). Users add entries manually;
there is no external media API yet.

## How to work with me

I am learning while building. Act as a mentor:

- Before each step, briefly explain WHAT you are doing and WHY.
- After each step, tell me what to review in the diff, and suggest a git commit message.
- Explain any new concept (RLS, Server Actions, proxy, caching, etc.) before using it.
- If my instructions conflict with current official docs, tell me and follow the docs.

## Stack

- Next.js 16 (App Router, `src/` dir, import alias `@/*`), TypeScript strict, React 19.
  Cache Components is enabled. Next.js 16 uses `src/proxy.ts` (not `middleware.ts`).
  Request-time reads (cookies, searchParams, params, Supabase queries) go inside `<Suspense>`.
  Anything reading the clock/randomness on the server needs `await io()` first (the Supabase
  server client already does this). Never `"use cache"` per-user data.
  Check `preview_logs` while LOGGED IN: some prerender errors only appear with a session.
- Tailwind CSS v4 (config lives in `src/app/globals.css`, there is no `tailwind.config`).
- shadcn/ui (Base UI primitives, `base-nova` style). Components are copied into
  `src/components/ui/` and are ours to edit. For forms use the `Field` components with
  `useActionState` and Server Actions, not react-hook-form.
- Supabase (Postgres, Auth, later Storage) via `@supabase/supabase-js` and `@supabase/ssr`.
  Hosted project, no local Docker. Supabase CLI v3 is a dev dependency (`npx supabase ...`).
  In CLI v3, commands target a LOCAL database by default: pass `--remote` to reach the hosted
  project (e.g. `npx supabase db push --remote`). Config lives in `supabase/config.jsonc`.
- Zod for validation. Prettier + ESLint for code style. Deploy target: Vercel.

## Commands

- `npm run dev` start the dev server
- `npm run lint` / `npm run typecheck` / `npm run build` checks (run all three before saying a change is done)
- `npm run format` format everything with Prettier (`npm run format:check` to only check)
- `npm run gen:types` regenerate `src/types/database.ts` from the linked Supabase project

## Project rules

- Never disable RLS or use the service role / secret key to fix a permission error. Fix the policy.
- Never expose secrets. Only `NEXT_PUBLIC_` vars may reach the browser, and never the secret key.
  Never create or edit `.env.local`; the user manages it. `.env.example` lists variable names only.
- Every Server Action: check auth with `supabase.auth.getUser()` first, then validate input with Zod.
- Mutations that need user feedback RETURN a result (e.g. `{ success: { title } }`) instead of
  `redirect()`: the client shows a toast and navigates (`router.back()` in a dialog,
  `router.replace()` on a full page). Call `revalidatePath` + `refresh()` before returning.
- Cache Components keeps left pages alive in a hidden `<Activity>` (state and effects survive).
  Effects re-run when a page is shown again: handle one-shot results once (guard with a ref), and
  reset throwaway UI by keying it on `useRouter().bfcacheId` (see `entry-dialog.tsx`).
- Auth checks: `getUser()` in Server Actions, Route Handlers and protected pages (authoritative,
  hits the Auth server). `getClaims()` only in `src/proxy.ts`, which refreshes the session and
  redirects. Never trust `getSession()` on the server. The proxy is not the only auth check:
  protected pages verify the user themselves.
- Every schema change goes in a new migration file in `supabase/migrations/`; never edit a
  migration that has been pushed. Regenerate types afterwards (`npm run gen:types`).
- Ownership is enforced in the database: RLS policies use `auth.uid() = user_id`, and a
  composite foreign key `(category_id, user_id)` ensures an entry's category belongs to the
  same user. Deleting a category that still has entries is blocked (`NO ACTION`).
- Server Components by default; add `"use client"` only where interactivity is needed.
- Never use `dangerouslySetInnerHTML` for user content.
- Don't add dependencies without asking first and explaining why.
- Handle loading, empty and error states in UI.
- Keep changes small.

## Design

Dark mode only (no toggle): `<html class="dark">` is permanent and `globals.css` has a single token
set with `color-scheme: dark` (so native date pickers, selects and scrollbars are dark too). Colors
are semantic tokens; use token classes (`bg-primary`, `text-muted-foreground`, `bg-highlight`),
never raw hex values in components. Add a token in `globals.css` if one is missing.

- Midnight Navy `#0B2132`: `background`. Surfaces are lighter navy (`card`/`popover` `#112D44`,
  `secondary`/`accent` `#183A55`), `navy-deep` `#061826` for overlays and the page bottom.
- Cloud White `#F7FAFC`: `foreground` (text) and `primary` (default solid buttons, navy text).
  `muted-foreground` `#A9BCCB` for secondary text. Borders are white at 10–16%.
- Icy Blue `#97C1E6`: `highlight`. For CTAs (`<Button variant="highlight">`), "watching"
  badges, active states, progress fills and the focus `ring`. Icy-blue text on navy is readable
  (8.7:1, 6.2:1 on `secondary`), but never use it for body text, errors/warnings, faded or disabled
  states, or on top of images, and keep it sparing so it still means "act here". It is about as
  bright as `muted-foreground`, so never mark an active state with icy-blue text alone: add a fill.
- Contrast must meet WCAG AA (4.5:1 for text). Check new color pairs before using them.

Glass surfaces (utilities in `globals.css`):

- `glass`: translucent navy + light backdrop blur + thin light border + soft shadow. For the
  header, dialogs, popovers and single panels. `Card` and `AlertDialog` already use it.
- `glass-list`: same look, but blur only from `md` up. Use it for repeated items (entry cards,
  category rows, stat tiles): many blurred layers are slow to scroll on phones.
- Both fall back to solid `card` under `prefers-reduced-transparency` and when blur is unsupported.
  The page background is a calm fixed glow layer (`body::before`); keep it subtle.

Buttons (`src/components/ui/button.tsx`): interaction states are defined once in the variants,
never per page. Solid variants (default, highlight) get darker on hover and darker still on
press; translucent ones (outline, secondary, ghost, destructive tint) get a stronger overlay instead (darker is
invisible on navy). 150ms transitions, an icy-blue `focus-visible` ring, no motion under reduced motion.

Mobile: phones (< `sm`) get a fixed bottom tab bar (`src/components/app-nav.tsx`) and a slim header;
`main` pads its bottom to clear it. Touch targets are 44px on any touch screen: write `h-11 sm-fine:h-8`
(`sm-fine:` = 640px+ with a mouse, defined in `globals.css`); keep `sm:` for layout only. The root
`viewport` sets `viewport-fit=cover`, so fixed edges must pad by `env(safe-area-inset-*)`.

Loading: pass `loading={pending}` and `loadingText="Saving"` to `Button` (spinner, disabled,
`aria-busy`, same width, screen-reader text). Never swap the label for "Saving…" text.
Skeletons: use `Skeleton` / the shaped skeletons in `src/components/skeletons.tsx`, shaped like
the real content and wrapped in a `role="status"` region. The shimmer is static under
`prefers-reduced-motion`.

Feedback: use `notify.success(title, detail?)` / `notify.error(title, detail?)` from
`src/lib/notify.ts` (Sonner, mounted once in the root layout) for the result of every user action,
success and failure. Keep inline field errors for validation; the toast is the summary.

Add/edit dialogs: intercepting + parallel routes. `src/app/(app)/@modal` holds `(.)entries/...`
pages wrapped in `EntryDialog` (full-height sheet on phones, centered on desktop; the form portals its buttons into a solid footer row outside the scroll area);
refresh or a direct link renders the normal full page. Content lives in shared Server Components
(`new-entry-content.tsx`, `edit-entry-content.tsx`) used by both. Closing = `router.back()`, with a
discard warning when the form is dirty. To close the slot on other routes, add an explicit
`@modal/<route>/page.tsx` returning null; never a `[...catchAll]` (it also claims `/login` and
`/signup` from the `(auth)` route group and 404s them).

## Git

- Remote: GitHub over HTTPS (`origin`), default branch `main`.
- Don't commit or push unless asked; suggest the commit message instead.
