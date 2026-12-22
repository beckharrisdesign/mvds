# add-button-touch-size: design

> **Review in Figma: [`02.0 Propose: add-button-touch-size update`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=25-190)**

## Context

Button stops at 40px, so 47 of 145 Buttons in the experiments override its height.
The proposal, spec and discovery are approved: `xl` and `icon-xl` at 48px, with the
padding and text of `lg`. This document says how that gets built and shown.

## Goals / Non-Goals

**Goals:**

- `xl` and `icon-xl` in every variant, measured by a test in light and dark.
- Storybook shows all eight sizes, says which to pick, and has an icon-only button to copy.

**Non-Goals:**

- Focus and hover contrast (F2 to F4). Katy approved leaving these for a separate change on 2026-12-22.
- Busy state, disabled links, default `type`, long labels, and F11 to F14. (Long `xl` labels were added afterwards, in #154.)
- Sizes for `Input` and `Select`, touch-only sizing, and any MVDS Core sync.

## User flow / IA

No flow. A builder picks a size by how people will use the screen:

| People… | Text button | Icon-only button |
| --- | --- | --- |
| tap it on a phone or tablet | `xl` | `icon-xl` |
| click it with a mouse | `sm`, `default`, `lg` | `icon-sm`, `icon`, `icon-lg` |

## Visual design / Figma

| Item | Value |
| --- | --- |
| Primary file URL | [add-button-touch-size](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv) (`cx1LcO2MnaLgkRBgZYlcbv`) |
| As-is page / frame | [`0.0 As is`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=3-196) / `3:196` |
| Rough round | [`01.0 Propose: add-button-touch-size`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=3-254) / `3:254`, low fidelity prototype |
| Eval | [`0.5 Eval`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=20-247) / `20:247` |
| Proposed page / frame | [`02.0 Propose: add-button-touch-size update`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=25-190), boards `Light` `25:191` and `Dark` `25:291`, mid fidelity prototype |
| Eval delta | [`02.5 Eval Delta`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=27-238) / `27:238` |
| Libraries / version | MVDS Core Tokens, Scales and components, live by key. `figma/change-file-setup.js` returned `ok: true`. `xl` and `icon-xl` aren't in Core, so they come from the local set made for `01.0` (`3:371`). |
| Breakpoints | Component boards, not a page. Storybook was rendered at 390 and 1024px. |
| Status | approved by Katy, 2026-12-22, ready for apply |

**Where Figma and code differ**, for the next requested Core sync. None of it comes from this change:

- Core underlines Link at rest. Code underlines it only on hover, so `02.0` removes the underline.
- In dark, Core's outline and destructive fills are darker than what code renders.

## Eval Summary → Proposal

| 0.6 item | How the proposal addresses it |
| --- | --- |
| **F1:** no size reaches 44px | `xl` is 48px tall and `icon-xl` is 48 × 48px, in all six variants. The default stays 32px, so a builder still has to pick `xl`. |
| **F9:** Storybook shows 3 of 6 sizes | The Sizes story and size control list all eight, each text size above its icon-only twin. |
| **F10, in part:** no icon example, no guidance | A With icons story has icon and label, label and icon, and an icon-only button with its `aria-label`. The Sizes text says which size to pick. |

**Don't-breaks touched:** none. `className`, `asChild`, `data-slot` and `ref` work as they
do now. In the prototype, the existing sizes measured the same as today.

**Rough round → conditioned round:**

- **Kept from `01.0`:** the component set, the two experiment screens, and option A.
- **Added:** each size beside its icon twin (F9), icon examples and which size to pick (F10), all six variants, and a dark board.
- **Dropped:** options B and C, because Katy chose A.

## Eval Delta (1.5)

> Run by a new isolated subagent on a working code prototype of this design, plus the
> `02.0` board before its icon row and fixes were added. It wrote its own findings before it saw the
> baseline. The fixes marked below came after, and I checked them, not the subagent.

**No regressions.**

| 0.5 finding | Disposition | Note |
| --- | --- | --- |
| F1 | addressed | 48px measured in every variant and on a link. The subagent said "partly", because the default is still 32px. That's deliberate. |
| F2, F3 | deliberately preserved | Same numbers. The new sizes inherit the faint focus. Separate change. |
| F4 | deliberately preserved | Same numbers. Same separate change. |
| F5, F6, F7, F8 | deliberately preserved | Unchanged. Later work. |
| F9 | addressed in part | All eight sizes show. The Disabled story still omits ghost and link. |
| F10 | addressed in part | Still missing: focus and invalid stories, and when to use each variant. |
| F11 | deliberately preserved | Ghost and link also look alike at 48px. |
| F12 | deliberately preserved | Unchanged. |
| F13 | deliberately preserved | Also at `xl`: a filled button paints 46px beside a 48px outline. The tappable box is 48px in both. |
| F14 | deliberately preserved | Unchanged. |
| **N1** | new → fixed | The icon text said padding tightens at every size. It doesn't at `sm`, and the text now says so. |
| **N2** | new → fixed | `icon-xl` was shown in two variants. The Touch sizes story now shows six. |
| **N3** | new → fixed for Link | The board underlined Link at rest. The dark fills still differ (see above). |
| **N4** | new → fixed | "Never raise a height" had nothing enforcing it. It's now advice: pick a size instead of setting a height. |
| **N5** | new → fixed in apply | A comment in `src/index.css` lists heights 24/32/40. |
| **N6** | new → fixed | Picking an icon size in the Playground would spill its text. It now shows an icon. |
| **N7** | new, not from this change | An icon-only button with no `aria-label` still compiles. |
| **N8** | new, not from this change | The icon is 14px in `sm` and 16px in `icon-sm`. |

## Decisions

1. **Classes.** `xl` is `h-12 gap-2 px-6` with `lg`'s icon-side padding, and `icon-xl` is
   `size-12`. No minimum width is needed: the padding alone is 48px, and a one-letter
   `xl` button measured 60px.
2. **Order in code.** `sm, default, lg, xl, icon, icon-sm, icon-lg, icon-xl`. The Figma
   manifest has to match it exactly.
3. **The size test lives in the stories.** Sizes and Touch sizes measure each `xl` and
   `icon-xl` with `getBoundingClientRect()`, and the failure message gives the measured
   and expected sizes. `npm test` already runs stories in light and dark, so no new
   script is needed.
4. **Prove the test can fail.** Apply sets each new size to 40px once, confirms the message,
   and puts it back.
5. **Two new stories, not bigger old ones.** Touch sizes and With icons are new, so Sizes is
   the only existing component story whose picture changes. Five landing-page stories also
   change, because they print the declared variant count or the build's commit.
6. **Comments to correct:** `button.tsx`, `input.tsx` and `src/index.css` each describe
   Button's heights as 24/32/40.

## Risks / Trade-offs

- **The 47 overrides stay until experiment-hub upgrades.** This only gives them
  something to move to.
- **`pdf-metadata-viewer` buttons grow 4px**, from 44 to 48, when they switch.
- **A 48px Button beside a 40px Input won't line up** until `Input` gets a matching size.
- **Focus stays faint at the new sizes** until the contrast change ships.
- **PR #150 moves the same Figma manifest file**, so it has to carry both sizes across.
