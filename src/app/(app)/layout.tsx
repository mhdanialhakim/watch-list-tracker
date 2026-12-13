import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { logout } from "@/lib/auth/actions";

// Shared shell for every logged-in page. "(app)" is a route group: it adds no URL segment.
// This layout reads no cookies, so it stays a static shell; each page checks the user itself.
// `modal` is the @modal parallel-route slot: the add/edit dialog when one is open, else null.
export default function AppLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-40 rounded-none glass">
        {/* Temporary phone fix until the mobile nav (Milestone 5): the links scroll sideways
            inside the header instead of making the whole page wider than the screen. */}
        <nav className="mx-auto flex w-full max-w-4xl [scrollbar-width:none] items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 [&>*]:shrink-0">
          <Link
            href="/dashboard"
            className="mr-auto pr-2 font-semibold tracking-tight whitespace-nowrap"
          >
            Watch Tracker
          </Link>
          <Link href="/dashboard" className={buttonVariants({ variant: "ghost" })}>
            Dashboard
          </Link>
          <Link href="/categories" className={buttonVariants({ variant: "ghost" })}>
            Categories
          </Link>
          <Link href="/stats" className={buttonVariants({ variant: "ghost" })}>
            Stats
          </Link>
          <Link href="/entries/new" className={buttonVariants({ variant: "highlight" })}>
            Add entry
          </Link>
          {/* A Server Action can be a form's action directly: works without client JS. */}
          <form action={logout}>
            <Button type="submit" variant="outline">
              Log out
            </Button>
          </form>
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 p-6">{children}</main>
      {modal}
    </div>
  );
}
