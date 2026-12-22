## Purpose

`button-sizes` is the set of heights MVDS Button offers, for text and icon-only
buttons. It is held to the 8-grid, and its largest size meets a 48px touch target, so
nobody has to override a height to make a button comfortable to tap.

## Outcomes

See `proposal.md` → Outcomes. In short: someone building a touch screen picks
`size="xl"` or `size="icon-xl"` and gets a 48px button, and every button already in
use looks exactly as it did.

## ADDED Requirements

### Requirement: A text button can be 48px tall

A builder picks `xl` and gets a button that's comfortable to tap, in any variant.

**Fails until:** `<Button size="xl">` renders 48px tall. Today `xl` isn't a size, so
TypeScript rejects it and no height is applied.

The system SHALL render `size="xl"` at least 48px tall (exactly 48px when its label fits on one line) and at least 48px wide, with 24px side padding and small text, in every variant.

#### Scenario: Builder picks xl in any variant

- **WHEN** a builder renders `size="xl"` in each of the six variants, with a label as short as one letter
- **THEN** every button measures 48px tall and at least 48px wide, with 24px side padding and the same text size as `lg`

#### Scenario: Builder puts an icon beside an xl label

- **WHEN** a builder renders `size="xl"` with an icon marked `inline-start` or `inline-end`
- **THEN** the button stays 48px tall, with 8px between icon and label and 16px of padding on the icon's side, as on `lg`

#### Scenario: Builder makes a link look like an xl button

- **WHEN** a builder renders `<Button asChild size="xl">` around a link
- **THEN** the link itself measures 48px tall, so the whole height can be tapped

### Requirement: A long xl label stays readable on a phone

A builder writes a long or translated label, and people on a narrow phone can still
read all of it. Added after 0.7.0, in #154 (F8).

**Fails until:** a long `xl` label fits inside a 320px column. In 0.7.0 it stays on
one line and runs past the edge.

The system SHALL wrap an `xl` label between words and grow the button to fit it, breaking inside a word only when that word is wider than the button. The other sizes SHALL stay on one line.

#### Scenario: Long label in a narrow column

- **WHEN** a builder renders `size="xl"` with a long label in a 320px column, alone, with an icon, or beside an `icon-xl` button
- **THEN** the button grows past 48px, the whole label stays inside it, and nothing runs past the column

#### Scenario: Short words in narrow columns

- **WHEN** a builder puts two `xl` buttons with one-word labels in two columns on a small phone
- **THEN** each word stays whole on one line, and both buttons are 48px tall

### Requirement: An icon-only button can be 48 by 48px

A builder picks `icon-xl` and gets a square, tappable icon button that lines up beside
an `xl` one.

**Fails until:** `<Button size="icon-xl">` renders 48 × 48px.

The system SHALL render `size="icon-xl"` at 48 × 48px in every variant, with the same 16px icon as `icon-lg`.

#### Scenario: Builder places an icon-xl button beside an xl button

- **WHEN** a builder renders `size="icon-xl"` with an accessible name next to `size="xl"`
- **THEN** the icon button measures 48 × 48px, its icon measures 16px, and both buttons are the same height

### Requirement: Existing sizes stay as they are

Nobody's current buttons move when they upgrade.

The system SHALL keep the rendered dimensions of `sm`, `default`, `lg`, `icon-sm`, `icon` and `icon-lg`, and keep `default` as the size used when none is given.

#### Scenario: Existing buttons are unchanged after the upgrade

- **WHEN** the six existing sizes, and a Button with no size, are rendered with the new version
- **THEN** they measure 24, 32 and 40px tall, 24, 32 and 40px square, and 32px tall with no size, and the only existing component story the visual regression check flags is Sizes, which gains the new buttons (landing-page stories that print a variant count or commit may also change)

### Requirement: A touch size can't shrink unnoticed

If a later edit makes a touch size smaller, the test run says so before it ships.

**Fails until:** a Button story measures the rendered size of `xl` and `icon-xl`.
Checking class names or visibility doesn't count.

The system SHALL measure `xl` and `icon-xl` in a rendered story in both light and dark, and fail when either is under 48px.

#### Scenario: Storybook shows and measures both touch sizes

- **WHEN** `npm test` runs the Button stories in light and in dark
- **THEN** both sizes appear in the Sizes story and the size control, pass the accessibility check, and measure 48px

#### Scenario: Someone shrinks a touch size

- **WHEN** `xl` or `icon-xl` is changed to render at 40px
- **THEN** `npm test` fails, and the message gives the measured size and the expected 48px

### Requirement: The Figma manifest knows both sizes

When Katy next asks for a sync, Figma gets the same sizes code has.

**Fails until:** `figma/components/button.figma.mjs` lists `xl` and `icon-xl`, each with
its dimensions.

The system SHALL list both sizes in Button's Figma manifest, in the same order as code, with 48px dimensions bound to `space-48`.

#### Scenario: Figma check covers the new sizes

- **WHEN** `npm run check:figma` runs with both sizes in code and in the manifest, and again with one missing from the manifest
- **THEN** the first run passes, and the second fails and names the size options that differ

## Not covered here

- **The release.** `proposal.md` → Done when 6 is a release step, so it goes in
  `tasks.md`, not in a requirement.
- **Katy's Figma library.** MVDS Core changes only when she asks for a sync.
