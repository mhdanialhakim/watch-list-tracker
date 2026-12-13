import { LogOutIcon } from "lucide-react";
import Link from "next/link";

import { DesktopNav, MobileTabBar } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/auth/actions";

// Shared shell for every logged-in page. "(app)" is a route group: it adds no URL segment.
// This layout reads no cookies, so it stays a static shell; each page checks the user itself.
// `modal` is the @modal parallel-route slot: the add/edit dialog when one is open, else null.
//
// Phones: header = name + log out; the pages live in a bottom tab bar (MobileTabBar).
// From `sm` up: the header holds the links and "Add new"; no tab bar.
export default function AppLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-40 rounded-none border-x-0 border-t-0 glass pt-[env(safe-area-inset-top)]">
        <nav
          aria-label="Header"
          className="mx-auto flex w-full max-w-4xl items-center gap-2 px-4 py-2 sm:px-6 sm:py-3"
        >
          <Link
            href="/dashboard"
            className="mr-auto flex min-h-11 items-center rounded-lg pr-2 font-semibold tracking-tight whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            Watch List Tracker
          </Link>
          <DesktopNav />
          {/* A Server Action can be a form's action directly: works without client JS.
              Log out is an account action, not a page: a divider sets it apart from the links, and
              it stays quiet (ghost, muted text, icon) so it can't be mistaken for the active tab. */}
          <form
            action={logout}
            className="flex items-center sm:ml-1 sm:border-l sm:border-border sm:pl-3"
          >
            <Button
              type="submit"
              variant="ghost"
              aria-label="Log out"
              className="size-11 px-0 text-muted-foreground hover:text-foreground sm:w-auto sm:px-2.5 sm-fine:h-8"
            >
              <LogOutIcon aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </form>
        </nav>
      </header>
      {/* Bottom padding on phones clears the fixed tab bar (and the safe area under it). */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:gap-8 sm:p-6">
        {children}
      </main>
      <MobileTabBar />
      {modal}
    </div>
  );
}
