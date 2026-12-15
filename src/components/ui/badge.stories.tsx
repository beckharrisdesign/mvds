import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { AlertTriangle, CheckCircle2, CircleDashed, XCircle } from "lucide-react"
import { Badge } from "./badge"
import { Inline } from "@/components/layout"

/**
 * Badge is a small variant-driven atom for labels, tags, and statuses. Unlike
 * Button — whose variants are an *action-emphasis* ladder — a Badge takes no
 * action, so its variants encode *meaning*: a **tone** for neutral labels
 * (`default`, `muted`, `outline`) and the **semantic status triad** as tints
 * (`success` / `neutral` / `warning` / `destructive` — good / in-progress /
 * needs attention / bad). The
 * `variant` prop (a CVA variant) is what the Figma generate-library flow turns
 * into a component property.
 */
const meta = {
  title: "UI/Badge",
  component: Badge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: [
        "default",
        "muted",
        "outline",
        "success",
        "neutral",
        "warning",
        "destructive",
      ],
    },
  },
  args: {
    children: "Badge",
    variant: "default",
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

/** Playground — drive every prop from the Controls panel. */
export const Playground: Story = {}

/** Tone — neutral labels & tags, carrying no status meaning. */
export const Tone: Story = {
  render: () => (
    <Inline gap={8}>
      <Badge variant="default">Default</Badge>
      <Badge variant="muted">Muted</Badge>
      <Badge variant="outline">Outline</Badge>
    </Inline>
  ),
}

/**
 * Status — the semantic set as tints: `success` (good), `neutral`
 * (in-progress / informational), `warning` (needs attention, you can still
 * continue), `destructive` (bad — blocked or lost). This is where a Badge
 * earns its keep — communicating state, not emphasis. Warning and destructive
 * sit close in lightness, so a status badge carries an icon and a word, never
 * hue alone.
 */
export const Status: Story = {
  render: () => (
    <Inline gap={8}>
      <Badge variant="success"><CheckCircle2 aria-hidden="true" />Active</Badge>
      <Badge variant="neutral"><CircleDashed aria-hidden="true" />Pending</Badge>
      <Badge variant="warning"><AlertTriangle aria-hidden="true" />Expiring soon</Badge>
      <Badge variant="destructive"><XCircle aria-hidden="true" />Failed</Badge>
    </Inline>
  ),
  // Warning is wired to its token (a real tint fill and text color), not just named.
  play: async ({ canvas }) => {
    const warning = canvas.getByText("Expiring soon")
    await expect(getComputedStyle(warning).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)" // mvds-allow no-hardcoded-color — transparent sentinel read back from the browser, not an authored color
    )
    await expect(getComputedStyle(warning).color).not.toBe(
      getComputedStyle(canvas.getByText("Failed")).color
    )
  },
}

/**
 * CssCheck — proves the token layer (`src/index.css`) loaded in Storybook and
 * the default Badge consumes `--primary` (non-transparent fill). Mirrors the
 * Button CssCheck so the same token assertion guards this atom too.
 */
export const CssCheck: Story = {
  play: async ({ canvas }) => {
    const badge = canvas.getByText("Badge")
    await expect(getComputedStyle(badge).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
  },
}
