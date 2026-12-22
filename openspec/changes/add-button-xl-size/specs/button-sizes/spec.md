# Capability: button-sizes

## Purpose

Button's sizes are a fixed set on the 8-grid, from 24px to 48px, so a prototype can choose a comfortable touch target by naming a size instead of adding a height class.

## Outcomes

See the Outcomes in `proposal.md`: `xl` is 48px tall on one line, `icon-xl` is 48 by 48, both work with every variant in light and dark, and no existing size changes.

## ADDED Requirements

### Requirement: xl is a 48px button with proportions to match

Someone building a touch-friendly screen gets a comfortable button from one prop.

**Fails until:** `<Button size="xl">` renders 48px tall with 32px side padding and a 16px label.

`Button` SHALL accept `size="xl"`, which sets a height of at least 48px, 32px side padding, an 8px icon gap and the `text-body` label size. On one line it SHALL be exactly 48px tall. A label too long for the space SHALL wrap, and the button grows to fit it.

#### Scenario: xl sets height, padding and label together

- **WHEN** a consumer renders `<Button size="xl">` with a one-line label and no extra classes
- **THEN** it is 48px tall, with 32px side padding and a 16px label in Button's usual medium weight

#### Scenario: An icon beside an xl label follows the lg pattern

- **WHEN** an `xl` button has an icon marked `data-icon` at either end of its label
- **THEN** the padding on the icon's side is 24px, the gap is 8px, and the icon is 16px

### Requirement: icon-xl is a 48px square

An icon-only button has the same touch target as `xl`.

**Fails until:** `<Button size="icon-xl">` renders 48 by 48.

`Button` SHALL accept `size="icon-xl"`, which renders a 48 by 48px button with a 16px icon.

#### Scenario: icon-xl is square

- **WHEN** a consumer renders `<Button size="icon-xl" aria-label="Zoom in">` around an icon
- **THEN** it is 48px wide and 48px tall, and the icon is 16px

### Requirement: Existing buttons do not change

Upgrading MVDS moves nothing already on screen.

**Fails until:** the six existing sizes render as they do today with the new sizes in place.

The change MUST NOT alter the height, padding, label size or default of any existing Button size.

#### Scenario: Existing sizes render the same

- **WHEN** the existing Button stories are compared with `main`
- **THEN** they show no visual change, and a Button with no `size` is still 32px tall

### Requirement: Both sizes are covered by stories in every state

The new sizes are proven where components are verified, with awkward content included.

**Fails until:** the Button stories cover both sizes and `npm test` passes them in light and dark.

`button.stories.tsx` SHALL show both sizes in every variant and disabled, and `xl` with an icon and with a long label.

#### Scenario: Both sizes pass in light and dark

- **WHEN** `npm test` runs the Button stories
- **THEN** the measured sizes match this spec, and the accessibility checks report no violations in either mode

#### Scenario: A long label stays readable on a narrow screen

- **WHEN** an `xl` button with a long label sits in a container 320px wide
- **THEN** the label wraps between words, the whole label can be read, and the page doesn't scroll sideways

### Requirement: The written rules match the code

Agents read the rules and the Figma manifest, so both name the new sizes.

**Fails until:** the house rules list 24/32/40/48 for Button, and `check:figma` passes with both options declared.

The house rules and Button's Figma manifest SHALL list the same sizes as `button.tsx`.

#### Scenario: Figma manifest matches the code

- **WHEN** `npm run check:figma` runs after the change
- **THEN** it passes with `xl` and `icon-xl` in Button's `size` options
