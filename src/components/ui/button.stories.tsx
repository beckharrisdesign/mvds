import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { ArrowRight, Camera, Plus, Settings } from "lucide-react"
import { Button } from "./button"
import { Grid, Inline, Stack } from "@/components/layout"

/**
 * Button is the canonical variant-driven atom. Its `variant` and `size` props
 * (CVA variants) are exactly what the Figma generate-library flow turns into
 * component properties — making this the cleanest proof of the code → Figma link.
 */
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

/**
 * Asserts the RENDERED box, so a size that shrinks fails here whatever classes
 * it carries. Compared as text so the failure names the button and gives both
 * the measured and the expected size.
 */
async function expectHeight(button: HTMLElement, height: number) {
  const name = button.getAttribute("aria-label") ?? button.textContent
  const box = button.getBoundingClientRect()
  await expect(`"${name}" is ${box.height}px tall`).toBe(
    `"${name}" is ${height}px tall`
  )
}

async function expectSquare(button: HTMLElement, side: number) {
  const name = button.getAttribute("aria-label")
  const box = button.getBoundingClientRect()
  await expect(`"${name}" is ${box.width} × ${box.height}px`).toBe(
    `"${name}" is ${side} × ${side}px`
  )
}

/** Playground — drive every prop from the Controls panel. */
export const Playground: Story = {
  render: ({ children, ...args }) =>
    args.size?.startsWith("icon") ? (
      <Button {...args} aria-label="Add">
        <Plus />
      </Button>
    ) : (
      <Button {...args}>{children}</Button>
    ),
}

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

/**
 * Every size, with its icon-only twin below: 24 / 32 / 40 / 48px. Use `xl` and
 * `icon-xl` for anything people tap on a phone or tablet, and the smaller sizes
 * for screens used with a mouse. Pick a size instead of setting a height.
 */
export const Sizes: Story = {
  render: () => (
    <Stack gap={16}>
      <Inline gap={8}>
        <Button size="sm">Small</Button>
        <Button size="default">Default</Button>
        <Button size="lg">Large</Button>
        <Button size="xl">Extra large</Button>
      </Inline>
      <Inline gap={8}>
        <Button size="icon-sm" aria-label="Add, small">
          <Plus />
        </Button>
        <Button size="icon" aria-label="Add, default">
          <Plus />
        </Button>
        <Button size="icon-lg" aria-label="Add, large">
          <Plus />
        </Button>
        <Button size="icon-xl" aria-label="Add, extra large">
          <Plus />
        </Button>
      </Inline>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const button = (name: string) => canvas.getByRole("button", { name })
    await expectHeight(button("Small"), 24)
    await expectHeight(button("Default"), 32)
    await expectHeight(button("Large"), 40)
    await expectHeight(button("Extra large"), 48)
    await expectSquare(button("Add, small"), 24)
    await expectSquare(button("Add, default"), 32)
    await expectSquare(button("Add, large"), 40)
    await expectSquare(button("Add, extra large"), 48)
  },
}

/**
 * The 48px touch sizes in every variant, and on a link through `asChild`.
 */
export const TouchSizes: Story = {
  render: () => (
    <Stack gap={16}>
      <Inline gap={8}>
        <Button size="xl">Default</Button>
        <Button size="xl" variant="secondary">
          Secondary
        </Button>
        <Button size="xl" variant="outline">
          Outline
        </Button>
        <Button size="xl" variant="ghost">
          Ghost
        </Button>
        <Button size="xl" variant="destructive">
          Destructive
        </Button>
        <Button size="xl" variant="link">
          Link
        </Button>
      </Inline>
      <Inline gap={8}>
        <Button size="icon-xl" aria-label="Add, default">
          <Plus />
        </Button>
        <Button size="icon-xl" variant="secondary" aria-label="Add, secondary">
          <Plus />
        </Button>
        <Button size="icon-xl" variant="outline" aria-label="Add, outline">
          <Plus />
        </Button>
        <Button size="icon-xl" variant="ghost" aria-label="Add, ghost">
          <Plus />
        </Button>
        <Button
          size="icon-xl"
          variant="destructive"
          aria-label="Add, destructive"
        >
          <Plus />
        </Button>
        <Button size="icon-xl" variant="link" aria-label="Add, link">
          <Plus />
        </Button>
      </Inline>
      <Inline gap={8}>
        <Button size="xl">A</Button>
        <Button asChild size="xl" variant="outline">
          <a href="#history">See your history</a>
        </Button>
      </Inline>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const buttons = canvas.getAllByRole("button")
    const icons = buttons.filter((b) => b.dataset.size === "icon-xl")
    const labelled = buttons.filter((b) => b.dataset.size === "xl")
    await expect(icons).toHaveLength(6)
    await expect(labelled).toHaveLength(7)
    for (const icon of icons) await expectSquare(icon, 48)
    for (const button of [...labelled, canvas.getByRole("link")]) {
      await expectHeight(button, 48)
      await expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(48)
      const { paddingLeft, paddingRight, fontSize } = getComputedStyle(button)
      await expect([paddingLeft, paddingRight, fontSize]).toEqual([
        "24px",
        "24px",
        "14px",
      ])
    }
  },
}

/**
 * Icons. Beside a label, mark the icon `data-icon="inline-start"` or
 * `"inline-end"` so the padding on its side tightens (every size except `sm`,
 * which is already tight). On its own, an icon needs an `aria-label` that says
 * what the button does.
 */
export const WithIcons: Story = {
  render: () => (
    <Inline gap={8}>
      <Button size="xl">
        <Camera data-icon="inline-start" />
        Take photo
      </Button>
      <Button size="xl" variant="outline">
        Continue
        <ArrowRight data-icon="inline-end" />
      </Button>
      <Button size="icon-xl" variant="ghost" aria-label="Settings">
        <Settings />
      </Button>
    </Inline>
  ),
  play: async ({ canvas }) => {
    const before = canvas.getByRole("button", { name: "Take photo" })
    const after = canvas.getByRole("button", { name: "Continue" })
    const alone = canvas.getByRole("button", { name: "Settings" })
    const inset = (button: HTMLElement) => {
      const { paddingLeft, columnGap, paddingRight } = getComputedStyle(button)
      return [paddingLeft, columnGap, paddingRight]
    }
    await expect(inset(before)).toEqual(["16px", "8px", "24px"])
    await expect(inset(after)).toEqual(["24px", "8px", "16px"])
    await expectHeight(before, 48)
    await expectHeight(after, 48)
    await expectSquare(alone, 48)
    await expect(alone.querySelector("svg")?.getBoundingClientRect().width).toBe(16)
  },
}

const LONG_LABEL = "Download the full assessment history as a PDF"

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
            <Plus data-icon="inline-start" />
            {LONG_LABEL}
          </Button>
        </Inline>
        <Inline gap={8} wrap={false}>
          <Button size="xl" variant="secondary">
            {LONG_LABEL}
          </Button>
          <Button size="icon-xl" variant="outline" aria-label="Add">
            <Plus />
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
      await expect(button.getBoundingClientRect().height).toBeGreaterThan(48)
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
      await expect(button.getBoundingClientRect().height).toBe(48)
    }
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
      <Button variant="link" disabled>
        Link
      </Button>
    </Inline>
  ),
}

/** Link is underlined at rest at every size, so it never reads as ghost. */
export const Link: Story = {
  render: () => (
    <Inline gap={8}>
      <Button variant="link" size="sm">
        Small
      </Button>
      <Button variant="link">Default</Button>
      <Button variant="link" size="lg">
        Large
      </Button>
      <Button variant="ghost">Ghost</Button>
    </Inline>
  ),
  play: async ({ canvas }) => {
    const line = (name: string) =>
      getComputedStyle(canvas.getByRole("button", { name })).textDecorationLine
    for (const name of ["Small", "Default", "Large"]) {
      await expect(line(name)).toBe("underline")
    }
    await expect(line("Ghost")).toBe("none")
  },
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
