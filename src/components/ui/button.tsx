import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { Spinner } from "@/components/ui/spinner";

/*
 * Interaction states, defined once here (never per page):
 * - Solid variants (default, highlight): hover a bit darker, press darker still.
 * - Dark/translucent variants (outline, secondary, ghost, destructive): "darker" is invisible on navy, so they
 *   get a light overlay on hover and a stronger one on press, plus a tiny scale on press.
 * - All: 150ms colour/filter transition and an icy-blue focus-visible ring for keyboard users.
 */
const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,filter,scale] duration-150 ease-out outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-0 disabled:pointer-events-none disabled:opacity-50 aria-busy:opacity-100 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/40 motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Cloud White with navy text: the default solid button.
        default: "bg-primary text-primary-foreground hover:brightness-90 active:brightness-80",
        // Brand CTA: Icy Blue background with navy text.
        highlight:
          "bg-highlight text-highlight-foreground hover:brightness-90 active:brightness-80",
        // Icy blue tint + icy-blue border: a secondary "act here" (e.g. +1 on cards). Lighter than the solid
        // CTA so a list of cards isn't a wall of icy-blue. Tints stay at 15% or less so the text keeps 4.5:1+ (5.4:1 pressed, on card navy).
        "highlight-soft":
          "border-highlight/35 bg-highlight/10 text-highlight hover:border-highlight/60 hover:bg-highlight/14 active:scale-[0.98] active:bg-highlight/15",
        outline:
          "border-input bg-foreground/5 hover:border-foreground/25 hover:bg-foreground/10 active:scale-[0.98] active:bg-foreground/15 aria-expanded:bg-foreground/10",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] active:scale-[0.98] active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_16%)] aria-expanded:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)]",
        ghost:
          "hover:bg-foreground/10 hover:text-foreground active:scale-[0.98] active:bg-foreground/15 aria-expanded:bg-foreground/10",
        destructive:
          "bg-destructive/15 text-destructive hover:bg-destructive/25 focus-visible:ring-destructive/50 active:scale-[0.98] active:bg-destructive/30",
        link: "text-foreground underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner, disables the button and sets aria-busy. Width stays the same. */
    loading?: boolean;
    /** Screen-reader text while loading, e.g. "Saving". */
    loadingText?: string;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  loadingText = "Loading",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          {/* The label stays in the layout (invisible) so the button keeps its width. */}
          <span className="invisible inline-flex items-center gap-[inherit]" aria-hidden="true">
            {children}
          </span>
          <span className="absolute inset-0 flex items-center justify-center">
            <Spinner aria-hidden="true" role="presentation" aria-label={undefined} />
          </span>
          <span className="sr-only">{loadingText}</span>
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
