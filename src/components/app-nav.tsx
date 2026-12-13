"use client";

import { ChartColumnIcon, LayoutListIcon, PlusIcon, TagsIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutListIcon },
  { href: "/categories", label: "Categories", icon: TagsIcon },
  { href: "/stats", label: "Stats", icon: ChartColumnIcon },
] as const;

type IsActive = (href: string) => boolean;
const NONE_ACTIVE: IsActive = () => false;

/**
 * Renders `Nav` with the real "which page am I on" check. usePathname() is URL data that only
 * exists at request time (e.g. /entries/[id]/edit), so with Cache Components it must sit inside
 * <Suspense>. The fallback is the same nav with nothing marked active: it's prerendered, and
 * only the highlight streams in, so nothing shifts.
 */
function WithActiveState({ Nav }: { Nav: (props: { isActive: IsActive }) => React.ReactNode }) {
  return (
    <Suspense fallback={<Nav isActive={NONE_ACTIVE} />}>
      <ActiveNav Nav={Nav} />
    </Suspense>
  );
}

function ActiveNav({ Nav }: { Nav: (props: { isActive: IsActive }) => React.ReactNode }) {
  const pathname = usePathname();
  return <Nav isActive={(href) => pathname === href || pathname.startsWith(`${href}/`)} />;
}

/**
 * Header links from `sm` up. The current page gets aria-current="page" (screen readers announce
 * "current page") and a light background, so you always know where you are.
 */
export function DesktopNav() {
  return <WithActiveState Nav={DesktopNavLinks} />;
}

function DesktopNavLinks({ isActive }: { isActive: IsActive }) {
  return (
    <div className="hidden items-center gap-1 sm:flex">
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            // Touch tablets (640px+ with a finger) get 44px links, like every other control.
            "text-muted-foreground aria-[current=page]:bg-foreground/10 aria-[current=page]:text-foreground pointer-coarse:h-11",
          )}
        >
          {label}
        </Link>
      ))}
      <Link
        href="/entries/new"
        className={cn(buttonVariants({ variant: "highlight" }), "ml-1 pointer-coarse:h-11")}
      >
        Add new
      </Link>
    </div>
  );
}

/**
 * Bottom tab bar on phones (hidden from `sm` up). Thumbs reach the bottom of a phone screen far
 * more easily than the top, so the main pages live here; "Add" sits on the right, under a right
 * thumb. It pads itself by the safe area (home indicator / gesture bar), which works because the
 * root layout sets `viewport-fit=cover`.
 */
export function MobileTabBar() {
  return <WithActiveState Nav={TabBar} />;
}

function TabBar({ isActive }: { isActive: IsActive }) {
  const tab =
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/60 motion-reduce:transition-none";

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 rounded-none border-x-0 border-b-0 glass px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:hidden"
    >
      <ul className="flex items-stretch">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href} className="flex flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  tab,
                  active ? "text-highlight" : "text-muted-foreground active:text-foreground",
                )}
              >
                {/* Active = a tinted pill behind the icon, not just a text colour: icy blue and
                    the muted grey-blue are about equally bright. */}
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150 motion-reduce:transition-none",
                    active && "bg-highlight/18",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
        <li className="flex flex-1">
          <Link href="/entries/new" className={cn(tab, "group text-foreground")}>
            {/* Icy-blue bubble: the one "act here" spot in the bar. */}
            <span className="flex size-8 items-center justify-center rounded-full bg-highlight text-highlight-foreground transition-[filter] duration-150 group-active:brightness-90">
              <PlusIcon aria-hidden="true" className="size-5" />
            </span>
            Add
          </Link>
        </li>
      </ul>
    </nav>
  );
}
