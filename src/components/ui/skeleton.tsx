import { cn } from "cn";

// Lighter navy block with a gentle shimmer (static under prefers-reduced-motion).
// The shimmer lives in globals.css (`skeleton-shimmer`) so it's defined once.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="skeleton" className={cn("skeleton-shimmer rounded-md", className)} {...props} />
  );
}

export { Skeleton };
