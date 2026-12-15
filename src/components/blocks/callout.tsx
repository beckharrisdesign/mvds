import * as React from "react"
import { cn } from "@/lib/utils"
import { Inline } from "@/components/layout"

/**
 * Callout — a box for asides and notices. `tone="warning"` marks a non-blocking
 * heads-up (a limit reached, an action available): warning tint, a 4px
 * inline-start edge, the icon in `text-warning`, and a screen-reader-only
 * "Warning:" so the meaning never rides on color alone. Content stays
 * `text-foreground` — `muted-foreground` measures 4.32:1 on the warning tint and
 * fails AA, so don't put secondary text inside a warning Callout.
 */
const toneClass = {
  default: "bg-muted",
  // Tint alphas match check:contrast's TINT_PAIRS — change one, change both.
  warning: "bg-warning/10 dark:bg-warning/15 border-s-4 border-warning",
} as const

function Callout({
  icon,
  tone = "default",
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  icon?: React.ReactNode
  tone?: keyof typeof toneClass
}) {
  const content = (
    <div data-slot="callout-content" className="text-body text-foreground min-w-0">
      {tone === "warning" && <span className="sr-only">Warning: </span>}
      {children}
    </div>
  )
  return (
    <div
      data-slot="callout"
      data-tone={tone}
      className={cn("rounded-lg p-4", toneClass[tone], className)}
      {...props}
    >
      {icon != null ? (
        <Inline gap={8} align="start">
          <span
            data-slot="callout-icon"
            aria-hidden="true"
            className={cn("shrink-0", tone === "warning" ? "text-warning" : "text-foreground")}
          >
            {icon}
          </span>
          {content}
        </Inline>
      ) : (
        content
      )}
    </div>
  )
}

export { Callout }
