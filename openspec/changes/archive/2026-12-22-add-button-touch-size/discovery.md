# add-button-touch-size: discovery

> **Review in Figma: [`0.5 Eval`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=20-247)**

## As-is (0.0)

| Item | Value |
| --- | --- |
| Storybook story (eval target) | `UI/Button`: Playground, Variants, Sizes and Disabled, rendered at 390px (Variants also at 1024px), light and dark, plus one keyboard-focus capture |
| Figma `0.0 As is` page | [`0.0 As is`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=3-196), frame `3:196`. Unchanged since the proposal. |
| Scope note | This change adds two sizes to Button. The eval covers all of today's Button, so many findings fall outside the change. |

## Eval (0.5)

> Produced by an isolated subagent that was given only today's Button code,
> stories, tokens, renders, four excerpts of app code, and the 14
> `principles.config.mjs` records with an `evalLens`. It was told to open
> nothing else, and it saw no proposal, spec or `01.0`. The ledger is the subagent's,
> condensed. Corrections from checking it afterwards are listed below it.

| # | Violation | Rubric item (record id) | Predicted consequence | Severity |
| --- | --- | --- | --- | --- |
| F1 | No size reaches 44px. Sizes are 24, 32 and 40px, and apps override the height by hand. | consistency-and-standards | The same action is 32, 40, 44 or 48px depending on who remembered. Forgetting ships a 32px phone target. | high |
| F2 | Keyboard focus is too faint: ring 1.54:1 light and 1.88:1 dark, border 2.58:1 light and 4.18:1 dark. Outline in dark is worse (see below). | visibility-of-system-status | Low-vision keyboard users lose their place, mainly in light mode. | high |
| F3 | Destructive focus is fainter: border 2.23:1 light and 1.96:1 dark, ring 1.46:1 and 1.96:1. | visibility-of-system-status | Focus is hardest to see where a mistaken Enter costs most. | high |
| F4 | The destructive label drops below AA on hover: 4.38:1 light, 4.35:1 dark, 3.83:1 on a dark card. | none (near: consistency-and-standards) | The label gets harder to read just before the user commits. | medium |
| F5 | No busy state. Apps build their own label and disabled logic. | visibility-of-system-status | Busy and unavailable look the same. | medium |
| F6 | A Button wrapping a link (`asChild`) ignores `disabled`. | error-prevention | A "disabled" link looks active and still navigates. | medium |
| F7 | No default `type`, so a plain Button inside a form submits it. | error-prevention | Cancel or Discard could submit. | medium |
| F8 | Long labels have no plan: no wrap, no shrink, no truncation. | scale-to-the-data | A long or translated label overflows a phone. | medium |
| F9 | The "Every size" story and its size control show 3 of 6 sizes. The Disabled story omits ghost and link. | declarations-must-resolve | Readers never find the icon sizes, and a regression there wouldn't show in these stories. | medium |
| F10 | No story covers icons, `data-icon`, `asChild`, focus or invalid, and nothing says when to use each variant. | help-and-documentation | Icon-only buttons ship without a labelled example to copy. | medium |
| F11 | Ghost and link look alike at rest: no fill, border or underline. | recognition-rather-than-recall | On touch there is no hover cue to tell them from text. | medium |
| F12 | Outline and ghost change when expanded. Secondary, default, destructive and link don't. | consistency-and-standards | A secondary menu button looks the same open or closed. | low |
| F13 | Filled buttons paint 30px beside a 32px outline, because the fill stops inside a transparent border. | consistency-and-standards | Mixed rows look slightly uneven. | low |
| F14 | `aria-invalid` styling has no story, and the `sm` icon padding equals its base padding, so it does nothing. | outputs-need-readers | More to maintain with nothing showing it. | low |

**What checking the ledger changed**

- **Contrast (F2 to F4):** re-measured from computed styles in Chromium. The numbers above are those. They match the subagent's to within 0.02.
- **Outline in dark (F2), worse than reported:** the dark outline style wins over the focus border, so the border is 1.48:1 and the ring is 1.88:1. Neither reaches 3:1.
- **Override count (F1):** the subagent saw 12 of 12 Buttons overridden, because I picked excerpts that contain overrides. The real figure is 47 of 145.
- **Unused options (F14), partly dropped:** the subagent couldn't see use of `secondary`, `link`, `sm` or the icon sizes. The seven experiments do use them: 46 `secondary`, 2 `link`, 40 `sm`, 3 icon-only.
- **Not happening today (F6, F7):** none of the 35 `asChild` Buttons passes `disabled`, and no untyped Button sits directly inside a `<form>` in the same file. A form that wraps a separate component wouldn't show up in that check.
- **From code only:** F8, F11's touch effect and F12 were not rendered.

**Per-rubric summary (0–3, colour only):** visibility-of-system-status 1 ·
match-system-and-real-world 2 · user-control-and-freedom n/a ·
consistency-and-standards 1 · error-prevention 1 ·
recognition-rather-than-recall 2 · flexibility-and-efficiency-of-use 2 ·
aesthetic-and-minimalist-design 2 · error-recovery n/a ·
help-and-documentation 1 · no-runts n/a · scale-to-the-data 1 ·
declarations-must-resolve 2 · outputs-need-readers 2.

**Still open:** whether the experiments' own themes change the contrast results.

**Figma `0.5 Eval` page:** [`0.5 Eval`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=20-247) (`20:189`), boards `As is, with findings` (a copy of the as-is frame with numbered pins, plus a row of all six variants), `Findings` and `Eval Summary`. This markdown is canonical.

## Eval Summary (0.6)

> Input for the `02.0` design round. The split between this change and later
> ones is mine, not the subagent's.

**Top issues to fix in this change:**

1. **F1:** a 48px size in the component, so nobody overrides the height.
2. **F9:** the Sizes story and size control show every size, old and new.
3. **F10, in part:** a labelled icon-only button to copy, and a line on when to use the touch sizes.

**Top issues for a change of their own:**

- **F2, F3, F4 first:** focus and hover contrast. They affect every size, and the new sizes will inherit them. Fixing them changes how existing buttons look, which this change's spec rules out.
- **F5, F6, F7:** busy state, disabled links, default `type`.
- **F8, F11 to F14, and the rest of F10:** long labels, ghost vs link, expanded state, fill height, missing stories.

**Tradeoffs worth preserving:**

- The compact 24, 32 and 40px sizes suit dense desktop screens. The touch size is an addition.
- The soft red destructive style keeps a dangerous action from outshouting the primary one.
- Hover colours come from each variant's own token, so they follow a rebrand.
- Single-line labels keep button rows tidy.

**Don't-breaks:**

- `className` still wins over built-in sizes: 47 Buttons rely on it until they migrate.
- `asChild` links: 35 of 145 Buttons.
- `data-slot="button"`: estate-sale-planner's CSS targets it.
- `ref` still passes through.
- Label contrast at rest: 5.3:1 or better on the page, both modes.
- Existing sizes and padding.

## Status

Approved by Katy, 2026-12-22, with the contrast fixes (F2 to F4) left for a separate change.
