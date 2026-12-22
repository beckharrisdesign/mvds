import type { Meta, StoryObj } from "@storybook/react-vite"
import { ArrowRightIcon, PlusIcon } from "lucide-react"
import { expect } from "storybook/test"
import { Button } from "./button"
import { Grid, Inline, Stack } from "@/components/layout"

/**
 * Button is the canonical variant-driven atom. Its `variant` and `size` props
 * (CVA variants) are exactly what the Figma generate-library flow turns into
 * component properties — making this the cleanest proof of the code → Figma link.
 */
const VARIANTS = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const

const LONG_LABEL = "Download the full assessment history as a PDF"

/** Rendered height in CSS px. */
const heightOf = (el: Element) => el.getBoundingClientRect().height

/** Side padding, gap and label type as the browser resolved them. */
const metricsOf = (el: Element) => {
  const { paddingLeft, paddingRight, columnGap, fontSize, fontWeight } =
    getComputedStyle(el)
  return { paddingLeft, paddingRight, columnGap, fontSize, fontWeight }
}

const meta = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: [
        "default",
        "secondary",
        "outline",
        "ghost",
        "destructive",
        "link",
      ],
    },
    size: {
      control: "select",
      options: [
        "sm",
        "default",
        "lg",
        "xl",
        "icon-sm",
        "icon",
        "icon-lg",
        "icon-xl",
      ],
    },
    disabled: { control: "boolean" },
  },
  args: {
    children: "Button",
    variant: "default",
    size: "default",
    disabled: false,
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

/** Playground — drive every prop from the Controls panel. */
export const Playground: Story = {}

/** Every variant side by side (the set Figma maps to a `variant` property). */
export const Variants: Story = {
  render: () => (
    <Inline gap={8}>
      <Button variant="default">Default</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="link">Link</Button>
    </Inline>
  ),
}

/** The three compact text sizes — 24 / 32 / 40px. `AllSizes` shows every option. */
export const Sizes: Story = {
  render: () => (
    <Inline gap={8}>
      <Button size="sm">Small</Button>
      <Button size="default">Default</Button>
      <Button size="lg">Large</Button>
    </Inline>
  ),
}

/**
 * Every `size` option (maps to a `size` property in Figma). The play test pins
 * each height, so a change to an existing size fails here too.
 */
export const AllSizes: Story = {
  render: () => (
    <Stack gap={16}>
      <Inline gap={8} align="end">
        <Button size="sm">Small</Button>
        <Button>No size</Button>
        <Button size="default">Default</Button>
        <Button size="lg">Large</Button>
        <Button size="xl">Extra large</Button>
      </Inline>
      <Inline gap={8} align="end">
        <Button size="icon-sm" aria-label="Add, icon-sm">
          <PlusIcon />
        </Button>
        <Button size="icon" aria-label="Add, icon">
          <PlusIcon />
        </Button>
        <Button size="icon-lg" aria-label="Add, icon-lg">
          <PlusIcon />
        </Button>
        <Button size="icon-xl" aria-label="Add, icon-xl">
          <PlusIcon />
        </Button>
      </Inline>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const heights = Object.fromEntries(
      canvas
        .getAllByRole("button")
        .map((b) => [b.getAttribute("aria-label") ?? b.textContent, heightOf(b)])
    )
    await expect(heights).toEqual({
      Small: 24,
      "No size": 32,
      Default: 32,
      Large: 40,
      "Extra large": 48,
      "Add, icon-sm": 24,
      "Add, icon": 32,
      "Add, icon-lg": 40,
      "Add, icon-xl": 48,
    })
  },
}

/**
 * The 48px sizes, for touch-friendly screens: reach for these instead of adding
 * a height class to a smaller Button. Every variant, enabled and disabled.
 */
export const ExtraLarge: Story = {
  render: () => (
    <Stack gap={16}>
      {[false, true].map((disabled) => (
        <Stack key={String(disabled)} gap={8}>
          <Inline gap={8}>
            {VARIANTS.map((variant) => (
              <Button
                key={variant}
                size="xl"
                variant={variant}
                disabled={disabled}
              >
                {variant}
              </Button>
            ))}
          </Inline>
          <Inline gap={8}>
            {VARIANTS.map((variant) => (
              <Button
                key={variant}
                size="icon-xl"
                variant={variant}
                disabled={disabled}
                aria-label={`Add, ${variant}`}
              >
                <PlusIcon />
              </Button>
            ))}
          </Inline>
        </Stack>
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const buttons = canvas.getAllByRole("button")
    await expect(buttons).toHaveLength(VARIANTS.length * 4)
    for (const button of buttons) {
      await expect(heightOf(button)).toBe(48)
      if (button.dataset.size === "icon-xl") {
        await expect(button.getBoundingClientRect().width).toBe(48)
        const icon = button.querySelector("svg")!.getBoundingClientRect()
        await expect([icon.width, icon.height]).toEqual([16, 16])
      } else {
        await expect(metricsOf(button)).toEqual({
          paddingLeft: "32px",
          paddingRight: "32px",
          columnGap: "8px",
          fontSize: "16px",
          fontWeight: "500",
        })
      }
    }
  },
}

/** An icon beside an `xl` label: mark it `data-icon` to tighten that side to 24px. */
export const ExtraLargeWithIcon: Story = {
  render: () => (
    <Inline gap={8}>
      <Button size="xl">
        <PlusIcon data-icon="inline-start" />
        Add photos
      </Button>
      <Button size="xl" variant="outline">
        Next
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
    </Inline>
  ),
  play: async ({ canvas }) => {
    const leading = canvas.getByRole("button", { name: "Add photos" })
    const trailing = canvas.getByRole("button", { name: "Next" })
    await expect(metricsOf(leading)).toMatchObject({
      paddingLeft: "24px",
      paddingRight: "32px",
      columnGap: "8px",
    })
    await expect(metricsOf(trailing)).toMatchObject({
      paddingLeft: "32px",
      paddingRight: "24px",
      columnGap: "8px",
    })
    for (const button of [leading, trailing]) {
      await expect(heightOf(button)).toBe(48)
      await expect(
        button.querySelector("svg")!.getBoundingClientRect().width
      ).toBe(16)
    }
  },
}

/**
 * A long `xl` label wraps between words and the button grows, so nothing is cut
 * off in 320px. Only `xl` does this; the compact sizes stay on one line.
 */
export const LongLabel: Story = {
  render: () => (
    <div className="max-w-80" data-testid="narrow">
      <Stack gap={16}>
        <Inline gap={8}>
          <Button size="xl">{LONG_LABEL}</Button>
        </Inline>
        <Inline gap={8}>
          <Button size="xl" variant="outline">
            <PlusIcon data-icon="inline-start" />
            {LONG_LABEL}
          </Button>
        </Inline>
        <Inline gap={8} wrap={false}>
          <Button size="xl" variant="secondary">
            {LONG_LABEL}
          </Button>
          <Button size="icon-xl" variant="outline" aria-label="Add">
            <PlusIcon />
          </Button>
        </Inline>
      </Stack>
    </div>
  ),
  play: async ({ canvas }) => {
    const frame = canvas.getByTestId("narrow")
    const right = frame.getBoundingClientRect().right
    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth)
    for (const button of canvas.getAllByRole("button")) {
      await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(
        right
      )
    }
    for (const button of canvas.getAllByRole("button", { name: LONG_LABEL })) {
      await expect(heightOf(button)).toBeGreaterThan(48)
      // The label itself stays inside the button, top to bottom and side to side.
      const box = button.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(button)
      const label = range.getBoundingClientRect()
      await expect(label.left).toBeGreaterThanOrEqual(box.left)
      await expect(label.right).toBeLessThanOrEqual(box.right)
      await expect(label.top).toBeGreaterThanOrEqual(box.top)
      await expect(label.bottom).toBeLessThanOrEqual(box.bottom)
    }
  },
}

/** Two columns on a small phone: ordinary words stay whole, on one line. */
export const NarrowColumns: Story = {
  render: () => (
    <div className="max-w-68">
      <Grid cols={2} gap={8}>
        <Button size="xl">Continue</Button>
        <Button size="xl" variant="destructive">
          Destructive
        </Button>
      </Grid>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole("button")) {
      await expect(heightOf(button)).toBe(48)
    }
  },
}

/** Keyboard focus on an `xl` button. */
export const Focused: Story = {
  render: () => <Button size="xl">Continue</Button>,
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    const button = canvas.getByRole("button", { name: "Continue" })
    await expect(button).toHaveFocus()
    await expect(button.matches(":focus-visible")).toBe(true)
  },
}

/** Disabled state across variants. */
export const Disabled: Story = {
  render: () => (
    <Inline gap={8}>
      <Button disabled>Default</Button>
      <Button variant="secondary" disabled>
        Secondary
      </Button>
      <Button variant="outline" disabled>
        Outline
      </Button>
      <Button variant="destructive" disabled>
        Destructive
      </Button>
    </Inline>
  ),
}

/**
 * CssCheck — proves the token layer (`src/index.css`) actually loaded in
 * Storybook. `toBeVisible` would pass on an unstyled button; this asserts a
 * concrete token value instead. If `preview.tsx` failed to import the tokens,
 * `--primary` would be empty and the default Button would have no fill — both
 * assertions would fail. (Default = light mode via the preview theme decorator.)
 */
export const CssCheck: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /button/i })
    const root = document.documentElement
    const isDark = root.classList.contains("dark")
    // The token layer loaded AND the active mode applied: --primary resolves to
    // its light- or dark-mode value depending on the `.dark` class. Resolve both
    // the token and the expected value through the same engine before comparing —
    // browsers serialize oklch lightness inconsistently across Chromium versions
    // ("oklch(0.205 0 0)" vs "oklch(20.5% 0 0)"), so an exact string match is
    // brittle (it passes in vitest's Chromium but fails in Chromatic's capture).
    const resolveColor = (value: string) => {
      const probe = document.createElement("span")
      probe.style.color = value
      document.body.appendChild(probe)
      const computed = getComputedStyle(probe).color
      probe.remove()
      return computed
    }
    const primary = getComputedStyle(root).getPropertyValue("--primary").trim()
    await expect(resolveColor(primary)).toBe(
      resolveColor(isDark ? "oklch(0.922 0 0)" : "oklch(0.205 0 0)")
    )
    // ...and the default Button actually consumes it (non-transparent fill).
    await expect(getComputedStyle(button).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
  },
}
