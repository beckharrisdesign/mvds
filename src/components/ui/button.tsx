import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import * as Slot from "@radix-ui/react-slot"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-small font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // State modulation derives from the variant's own rest token, so it
        // self-scales to any brand — a fixed gradation step would be a brand-
        // specific guess, since nothing binds --primary to a rung on its own
        // scale. Solid surfaces soften toward the page; muted ones firm up
        // toward the text (see `secondary`) — each moving the way that reads
        // as "state" for its variant.
        default:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklch,var(--primary),var(--background)_20%)]",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        // Underlined at rest: --primary and --foreground are near-identical in
        // the default theme, so without it link reads as ghost. Hover thickens.
        link: "text-primary underline underline-offset-4 hover:decoration-2",
      },
      // MVDS: tuned to the 8-pt grid. Heights 24/32/40/48 (h-6/h-8/h-10/h-12), padding &
      // gap are multiples/fractions of 8 (px-2=8, px-4=16, px-6=24, gap-1=4,
      // gap-2=8). shadcn's off-grid defaults (h-7=28, px-2.5=10, gap-1.5=6) were
      // overridden; re-apply this after `shadcn add`/updating. (Icon GLYPH sizes
      // and border-radius are dimensions, not spacing — left as-is.)
      size: {
        sm: "h-6 gap-1 rounded-[min(var(--radius-md),12px)] px-2 text-caption in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        default:
          "h-8 gap-2 px-4 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-10 gap-2 px-6 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        // Touch: 48px clears the common 44–48px targets. Padding and type match lg.
        // 48 is a minimum: only xl wraps a long label, and grows to fit it.
        xl: "min-h-12 max-w-full shrink gap-2 px-6 py-2 text-center text-balance wrap-break-word whitespace-normal has-data-[icon]:text-left has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        icon: "size-8",
        "icon-sm":
          "size-6 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-10",
        "icon-xl": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
