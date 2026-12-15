import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import { Field } from "./field"
import { Input } from "@/components/ui/input"
import { Stack } from "@/components/layout"

/**
 * Field is the scaffold every form control plugs into: label, control slot,
 * and one line of support text (error wins over help). It owns the form
 * spacing rhythm (a single 8px gap) and wires accessibility automatically —
 * `htmlFor`, `aria-describedby`, `aria-invalid`. The Phase-2 controls
 * (Checkbox, Radio, Switch, Textarea, Select) compose into this instead of
 * re-implementing the anatomy.
 */
const meta = {
  title: "UI/Field",
  component: Field,
  tags: ["autodocs"],
  argTypes: {
    label: { control: "text" },
    help: { control: "text" },
    error: { control: "text" },
    required: { control: "boolean" },
  },
  args: {
    label: "Email address",
    children: (
      <Input type="email" placeholder="you@example.com" className="w-64" />
    ),
  },
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

/** Playground — drive label, help, error, and required from Controls. */
export const Playground: Story = {}

/** Every state of the anatomy side by side. */
export const States: Story = {
  render: (args) => (
    <Stack gap={24}>
      <Field {...args} label="Default" />
      <Field {...args} label="With help" help="We never share your email." />
      <Field {...args} label="Required" required help="Needed to sign in." />
      <Field
        {...args}
        label="With warning"
        help="We never share your email."
        warning="This looks like a work address. You can still use it."
      />
      <Field
        {...args}
        label="With error"
        help="We never share your email."
        error="Enter a valid email address."
      />
    </Stack>
  ),
}

/**
 * A11yWiring — proves the automatic wiring: the label points at the control,
 * help/error are linked via aria-describedby, and an error flips aria-invalid
 * on the control and replaces the help line.
 */
export const A11yWiring: Story = {
  args: {
    label: "Username",
    help: "Lowercase letters only.",
    error: "That username is taken.",
    required: true,
  },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText(/Username/)
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(input).toHaveAttribute("aria-required", "true")
    const description = canvas.getByRole("alert")
    await expect(description).toHaveTextContent("That username is taken.")
    await expect(input).toHaveAttribute(
      "aria-describedby",
      description.getAttribute("id") as string
    )
  },
}

/**
 * Warning — a non-blocking heads-up. It replaces help, is linked through
 * aria-describedby, and leaves the control valid: no aria-invalid, no
 * role="alert" (those mean "you can't continue").
 */
export const Warning: Story = {
  args: {
    label: "Sow-by date",
    help: "From the seed packet.",
    warning: "This date is in the past. You can still save it.",
  },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText(/Sow-by date/)
    await expect(input).not.toHaveAttribute("aria-invalid")
    await expect(canvas.queryByRole("alert")).toBeNull()
    await expect(canvas.queryByText("From the seed packet.")).toBeNull()
    const description = canvas.getByText(/This date is in the past/)
    await expect(input).toHaveAttribute(
      "aria-describedby",
      description.getAttribute("id") as string
    )
  },
}

/**
 * WarningAndError — precedence. When both are set the error wins: only the
 * error shows, it is announced as an alert, and the control is invalid.
 */
export const WarningAndError: Story = {
  args: {
    label: "Sow-by date",
    warning: "This date is in the past. You can still save it.",
    error: "Enter a date as MM/DD/YYYY.",
  },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText(/Sow-by date/)
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(canvas.getByRole("alert")).toHaveTextContent("Enter a date as MM/DD/YYYY.")
    await expect(canvas.queryByText(/This date is in the past/)).toBeNull()
  },
}
