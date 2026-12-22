# Add a 48px Button size, so touch buttons don't need a height override

> **Review in Figma: [`01.0 Propose: add-button-touch-size`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=3-254)**

## Human anchor

> "a larger Button size that reaches a 44–48px touch target. This is its own change,
> separate from add-component-contracts (draft PR #150), which now lists this change
> as a blocker and can't ship until it lands."

From Katy's brief for this change, 2026-12-22. The need was already on record in the
Labs code, from her phone test of `estate-sale-planner` on 2026-10-28
(`app/globals.css`):

> "the affordances on the buttons are way too small"

## Outcomes

- **Who:** agents and people building touch screens from MVDS, and the people tapping
  those buttons.
- **Job:** get a button that's comfortable to tap by picking a size, not by overriding
  a height.
- **Done when:**
  1. `<Button size="xl">` renders 48px tall in every variant, and is never narrower
     than 48px.
  2. `<Button size="icon-xl">` renders 48 × 48px.
  3. The existing six sizes render exactly as they do today.
  4. Storybook shows both new sizes, and a test **measures** the rendered 48px in light
     and dark. It fails if the size is missing or shrinks.
  5. `npm run check:figma` passes with both sizes listed in Button's Figma manifest.
  6. A release carries it, so the experiments have a version to move to.
- **Not doing:**
  - Changing any existing size, or the default.
  - A size that grows only on touch screens (decision 3).
  - Matching sizes for `Input` and `Select` (decision 4).
  - Editing experiment-hub. Swapping its overrides for `xl` is its own change there.
  - Syncing MVDS Core in Figma. That happens only when Katy asks.
  - Usage rules for Button. Those belong to `add-component-manifests`.

## Why

**Button stops at 40px.** Its heights are 24, 32 and 40. Common touch guidance starts
at 44: WCAG 2.5.5 (AAA) and Apple both use 44, and Material uses 48. All of today's
sizes do meet the lower WCAG 2.5.8 (AA) minimum of 24.

**The experiments work around it.** Recounted 2026-12-22 by parsing the JSX of
experiment-hub at `6e2d623`, the commit #150 measured. The totals match #150.

| Experiment | Buttons | Override height | What they set |
| --- | --- | --- | --- |
| `estate-sale-planner` | 73 | 1 | 56px, the round camera button |
| `exec-function-assessment` | 12 | 12 | 48px on 11, 64px on 1 |
| `pdf-metadata-viewer` | 40 | 33 | 44px on all 33 |
| `svg-to-stitch` | 9 | 1 | 44px minimum, grows with two lines of content |
| `pdf-to-calendar` | 5 | 0 | |
| `generative-sandbox` | 6 | 0 | |
| `image-dithering` | 0 | 0 | Uses `tokens.css` only |
| **Total** | **145** | **47** | **34 at 44px, 11 at 48px, 2 larger** |

Three details behind the total:

- **45 of the 47 land on 44–48px.** The other two go past it on purpose.
- **A new size can replace 44 of the 47.** The camera button, the 64px game button and
  the two-line row in `svg-to-stitch` would keep their overrides.
- **47 undercounts the need.** `estate-sale-planner` has a CSS rule that lifts *every*
  Button to 44px on touch screens, and a shared class constant that sets two more to
  44px. Neither shows up when you count overrides on the Button itself.

## What changes

| | `sm` | `default` | `lg` | **`xl` (new)** |
| --- | --- | --- | --- | --- |
| Height | 24 | 32 | 40 | **48** |
| Side padding | 8 | 16 | 24 | **24** |
| Text | caption | small | small | **small** |
| Icon-only twin | `icon-sm` | `icon` | `icon-lg` | **`icon-xl`, 48 × 48** |

- **48, not 44.** 48 is on the 8-grid and clears all three touch guidelines. 44 is off
  the grid, so it would break our own spacing rule inside our most-used control. The
  cost: 33 buttons in `pdf-metadata-viewer` grow by 4px when they switch.
- **Padding and text start the same as `lg`.** Only one of the 47 overrides changes
  text size, and it's the 64px button. The Figma round compared this with
  32px padding and with larger text, and Katy chose this one.
- **`icon-xl` comes with it** because every text size already has an icon twin, and
  `estate-sale-planner`'s header spec asks for 44 × 44 icon buttons.
- **The name says size, not purpose.** `xl` continues `sm` / `default` / `lg`. A name
  like `touch` would suggest the other sizes can't be used on touch screens.

## How this relates to `add-component-manifests` (PR #150)

That change was called `add-component-contracts` until it was renamed. It can point here
as `openspec/changes/add-button-touch-size/`.

- **This one lands first.** That's decision 4 in #150's proposal, which says this
  change "has no proposal yet". Now it does.
- **What it unblocks:** Button gets a supported answer at 48px, so a future height rule
  would flag real misuse and not a missing size.
- **The order is a choice, not a technical need.** #150's design now gives Button no
  usage rule, and says nothing there strictly needs this first.
- **It doesn't clear the overrides by itself.** Until experiment-hub upgrades and swaps
  them, all 47 stay.
- **One file overlaps.** This change adds two sizes to
  `figma/components/button.figma.mjs`. #150 then moves that file's contents into
  `button.manifest.mjs`, and has to carry both sizes across.

## Capabilities

### New Capabilities

- `button-sizes`: the sizes Button offers, including one that meets a 48px touch target.

### Modified Capabilities

None.

## Impact

- **Changed:** `src/components/ui/button.tsx`, `button.stories.tsx`,
  `figma/components/button.figma.mjs`, `CHANGELOG.md`, and the generated manifest
  snapshot if its contents change.
- **Input's comment goes stale.** `input.tsx` says its sizes mirror Button's, so the two
  line up side by side. That stops being true at `xl`, so the comment gets corrected.
- **Also in this PR, not part of Button:** `figma/change-file-setup.js`, its test, and
  the matching edits to `rules/figma.mdc` and the `mvds-default` schema. They let an
  agent set up a change's Figma file without asking Katy.
- **Dependencies:** none added.
- **Versioning:** additive, so a minor release. The hub depends on `^0.5.0`, which
  doesn't accept 0.6 or later, so it needs a deliberate upgrade to get this.
- **Figma library:** the next requested sync adds 24 Button variants (6 variants × 2
  sizes × 2 states), taking the set from 72 to 96. Until then, code is ahead of Figma.

## Decisions

**Approved by Katy, 2026-12-22, as recommended**, with option A from the Figma round:
24px side padding and small text.

1. **Is 48px the right height?** Recommended: yes, for the reasons above.
2. **Is `xl` / `icon-xl` the right name?** Recommended: yes.
3. **Leave out a size that grows only on touch?** `estate-sale-planner` keeps compact
   buttons on desktop and 44px on touch, which a fixed size can't do.
   Recommended: leave it out here and decide it separately, because it would change how
   every existing size behaves.
4. **Leave `Input` and `Select` for a follow-up?** Three Inputs and three Select
   triggers in the experiments are also raised to 44–48px, and a 48px Button beside a
   40px Input won't line up. Recommended: follow-up, so this change stays on Button.

## Figma round

Drawn 2026-12-22 as a **low fidelity prototype**, on live MVDS Core components.

| Page | Frame | What it shows |
| --- | --- | --- |
| [`00 Components`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=4-623) | `4:623` | Every MVDS Core component, colour, spacing step, radius and text style, ready to copy |
| [`0.0 As is`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=3-196) | `3:196` | Today's six sizes, and two screens from the experiments with their overrides |
| [`01.0 Propose: add-button-touch-size`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=3-254) | `3:254` | The same board with `xl` and `icon-xl`, and three padding and text options at 48px |

- **The new sizes are proposal-only.** `xl` and `icon-xl` sit beside the `01.0` board
  (`3:371`) as local components made from `lg` and `icon-lg`. MVDS Core is unchanged.
- **The screens are simplified.** Both are redrawn from experiment-hub's code at
  `6e2d623` in MVDS's own colours, with sample text for the task name and change count.
- **Chosen:** option A (24px padding, small text). B had 32px padding, and C had 16px
  text.

Rules for every round here: a new page each time and never an edit to an earlier one,
auto layout for all spacing, Katy's hand edits checked and carried forward, and kept
components copied forward instead of remade.

## Optional links

- The change this unblocks: <https://github.com/beckharrisdesign/mvds/pull/150>
- WCAG 2.5.5 Target Size (Enhanced): <https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html>
- WCAG 2.5.8 Target Size (Minimum): <https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>
- House rules: `AGENTS.md`
- Figma rules: `rules/figma.mdc`
