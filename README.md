This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Email setup

Signup uses email confirmation. In the Supabase dashboard:

- **Authentication → Sign In / Providers → Email**: turn **Confirm email** on.
- **Authentication → URL Configuration**:
  - **Site URL**: `https://my-watch-list-tracker.vercel.app`
  - **Redirect URLs**:
    - `http://localhost:3000/**`
    - `https://my-watch-list-tracker.vercel.app/auth/confirm`
    - optional, for Vercel preview deploys: `https://*-<your-vercel-team-slug>.vercel.app/**`

The app passes `emailRedirectTo` = `<current site>/auth/confirm`, so the same code works on
localhost and Vercel. If that URL isn't in the Redirect URLs list, Supabase falls back to the
Site URL and the link won't log anyone in. `/auth/confirm` handles both the default template
(`?code=`, PKCE) and a custom `token_hash` template. With the default template the link must be
opened in the same browser that signed up; elsewhere the email is still confirmed, but the user
has to log in.

**Built-in email sender limits:** Supabase's default sender only delivers to the email addresses
of members of your Supabase organization, and only a few emails per hour. It is for testing.
Set up **custom SMTP** (Authentication → Emails → SMTP Settings) before inviting anyone else to
sign up; that also unlocks editing the email templates.
