## Purpose

`warning` is MVDS's intent token for "this needs your attention, but nothing is
broken or blocked": a fourth member of the status set beside success, neutral and
destructive. It is held to WCAG AA in both modes as text, as a solid with its
foreground, and on its own tint, and it has an MVDS answer on every surface where
experiments signal status (badge, alert-shaped block, form field).

## Outcomes

See `proposal.md` → Outcomes. In short: an agent or person building on MVDS can
say "heads up" with a token instead of `amber-*`, and it passes AA wherever it is
used.

## ADDED Requirements

### Requirement: Warning is a token in both modes

A builder can write `text-warning`, `bg-warning` and
`bg-warning text-warning-foreground` and get a color authored for light and dark.

**Fails until:** `--warning` and `--warning-foreground` exist in `:root` and
`.dark` in `src/index.css`, and `bg-warning` resolves in a built story.

The system SHALL define `--warning` and `--warning-foreground` in both modes and expose them as Tailwind color utilities.

#### Scenario: Builder uses the warning token in light and dark

- **WHEN** a story renders `text-warning` and `bg-warning text-warning-foreground` and the theme toggles between light and dark
- **THEN** both render with the mode's own authored values, with no hardcoded color in the story

### Requirement: Warning passes AA wherever it is used as text

Warning text is readable on every surface MVDS puts it on.

**Fails until:** `npm run check:contrast` checks `warning-foreground` on `warning`,
and `warning` on `background`, on `card`, and on warning's own tint surface.

The system SHALL reach 4.5:1 for each warning text pairing in both modes, enforced by `check:contrast`.

#### Scenario: Contrast gate covers every warning pairing

- **WHEN** `npm run check:contrast` runs
- **THEN** it reports each warning pairing in light and dark, and fails if any is under 4.5:1

### Requirement: Badge can show a warning status

A builder can mark an item as needing attention with a badge, in the same
family as the existing success / neutral / destructive status badges.

The system SHALL offer a warning status on Badge, covered by its story in both modes.

#### Scenario: Builder shows a warning badge

- **WHEN** a builder renders a Badge with the warning status beside the other status badges
- **THEN** it reads as part of the same set, passes the story's a11y check in light and dark, and uses only tokens

### Requirement: An alert-shaped block can carry a warning

A builder can put a short, non-blocking heads-up (a limit reached, an action
available) in MVDS's alert-shaped block without hand-styling it.

The system SHALL let the alert-shaped block render in a warning treatment, covered by a story in both modes.

#### Scenario: Builder shows a limit-reached notice

- **WHEN** a builder renders the alert-shaped block with the warning treatment and a title, body and icon
- **THEN** the treatment comes from tokens only, the text passes AA, and the warning meaning does not rely on color alone

### Requirement: A form field can carry a non-blocking warning

A builder can tell someone filling a form "this is unusual, but you can still
continue", distinct from an error that blocks submission.

The system SHALL let Field show a warning message that does not mark the control invalid, with an error taking precedence when both are set.

#### Scenario: Builder shows a field warning

- **WHEN** a builder renders a Field with a warning message, and then with both a warning and an error
- **THEN** the warning case is announced to assistive tech without `aria-invalid`, and the error case shows only the error and sets `aria-invalid`
