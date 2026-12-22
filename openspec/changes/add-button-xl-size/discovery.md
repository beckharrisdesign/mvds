> # 🎨 REVIEW IN FIGMA
>
> ## 👉 [Open the evaluation of today's Button](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=8-58)
>
> Page: **`0.5 Eval`**

# add-button-xl-size — discovery

## As-is (0.0)

| Item | Value |
| --- | --- |
| Storybook story (eval target) | `UI/Button`: Playground, Variants, Sizes, Disabled, rendered in Chromium in light and dark, plus focus and a 320px long-label test |
| App usage | Excerpts from experiment-hub `6e2d623`: `exec-function-assessment`, `pdf-metadata-viewer`, `estate-sale-planner`, `svg-to-stitch` |
| Figma `0.0 As is` page | [add-button-xl-size](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=2-178): frame `As is: Button sizes` (`2:178`), and `As is: variants, focus and long labels` (`8:13`), added for this eval |
| Scope note | Button's sizes, and what happens around them when apps need a bigger one |

**Reference values in the as-is frames:** the focus ring is drawn by hand, and the underline is
removed from `link`, because MVDS Core shows one at rest and the code doesn't.

## Eval (0.5)

> Produced by an isolated subagent that saw only the component, its renders, the app
> excerpts and the rubric (the 14 `principles.config.mjs` records with an `evalLens`). It
> had no proposal, specs or `01.0` page. Condensed in wording only.

| # | Violation | Rubric item (record id) | Predicted consequence | Severity |
| --- | --- | --- | --- | --- |
| F1 | Heights stop at 40px. Four apps add 44, 48 or 56px themselves. | none (near: consistency-and-standards) | Every touch app patches this again, and a missed button ships at 24 to 40px. | high |
| F2 | The patches use four mechanisms: a class, an inline style, a CSS rule on `data-slot`, and a hard size. They aim for 44 or 48px, always or only on touch. | consistency-and-standards | The same action has a different size in each app. | high |
| F3 | A patched size name stops being true. `size="sm"` renders 44px tall with 8px padding and 12px text. | recognition-rather-than-recall, declarations-must-resolve | Buttons of equal height look mismatched, and the code misleads. | medium |
| F4 | Labels never wrap or shorten (`whitespace-nowrap`, `shrink-0`). With a long label at 320px, the page scrolls to 403px. | scale-to-the-data | The end of the label is lost. Bigger sizes fail sooner. | high |
| F5 | A fixed height can't hold a second line. `SewOrder` overrides seven properties to fit one. | scale-to-the-data | Apps take the button apart and lose its spacing. | medium |
| F6 | `lg` has the same 14px label as the default, in a bigger box. At 48px and full width it still reads as body text. | none (near: recognition-rather-than-recall) | A primary action looks larger, not more important. | medium |
| F7 | The focus ring is faint in light mode: 1.54:1 outside and 2.58:1 at the border. | none (near: visibility-of-system-status) | Low-vision keyboard users can lose their place. | medium |
| F8 | There's no selected look. `SewOrder` draws one in the focus color. | consistency-and-standards | Selected and focused look alike. | medium |
| F9 | There's no busy state, only disabled. Seven `pdf-metadata-viewer` buttons disable while busy. | visibility-of-system-status | "Working" looks like "not allowed". | medium |
| F10 | `link` has no underline until hover, so it looks like `ghost`. | consistency-and-standards | People may not see that it's a link. | medium |
| F11 | The `Sizes` story says "every size" and shows three of six. No story covers icons, focus or a long label. | declarations-must-resolve | F1, F4 and F7 pass the checks unseen. | medium |
| F12 | `icon`, `icon-sm`, the `data-icon` rules and the button-group rules appear in no story or excerpt. | outputs-need-readers | They can break without notice. | low |
| F13 | Filled buttons paint 2px shorter than outline ones, because of the transparent border. | consistency-and-standards | Mixed rows look slightly uneven. | low |

**Checked afterwards:** F7's ratios match the color tokens. F12 is partly wrong, because the
subagent saw excerpts only: `Dropzone` uses `icon-sm` and the hub uses `icon` twice. The
`data-icon` rules really are unused in MVDS's source and the hub's apps.

**Per-rubric summary (0–3, color only):** visibility-of-system-status 1 ·
match-system-and-real-world 2 · user-control-and-freedom n/a · consistency-and-standards 1 ·
error-prevention 2 · recognition-rather-than-recall 1 · flexibility-and-efficiency-of-use n/a ·
aesthetic-and-minimalist-design 2 · error-recovery n/a · help-and-documentation 2 · no-runts
n/a · scale-to-the-data 0 · declarations-must-resolve 1 · outputs-need-readers 1

**Limits:** hover, pressed, invalid and expanded states weren't rendered. App findings come
from code, not from running screens.

**Figma `0.5 Eval` page:** [page `8:58`](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=8-58),
with pinned copies of both as-is frames (`8:93`, `8:133`), Findings (`8:146`), Eval Summary
(`8:201`) and Scores (`8:219`). F8 and F11 have nothing on screen to pin.

## Eval Summary (0.6)

> Generation input for the next Figma round.

**Top issues to fix:**
1. No size meets the touch height four apps need, and their patches disagree (F1, F2, F3).
2. Long or two-line labels overflow, or force a rebuild (F4, F5).
3. Focus in light mode, selected and busy states are weak or missing (F7, F8, F9).
4. `lg` adds little emphasis beyond its box (F6).
5. The stories wouldn't catch any of this (F11).

**Tradeoffs worth preserving:**
- Compact sizes on desktop. One app asks for this in its code.
- A short ladder on the 8-grid, with matching icon sizes.
- Labels that stay on one line when there's room.
- Quiet destructive styling, and hover colors that adapt to any brand.

**Don't-breaks:**
- `data-slot="button"`: `estate-sale-planner`'s touch rule depends on it.
- `className`, `style` and `asChild`.
- Buttons that already carry `min-h-11`, `min-h-12` or `px-8`.
- Every existing size and variant, in light and dark.

**What this change answers** (my split, not the subagent's):

| In this change | Not in this change |
| --- | --- |
| F1, F2, F3: `xl` and `icon-xl` give apps a real size. The apps switch after the release | F7: the focus ring, a token used by every control |
| F4, F5: for `xl` only. The approved specs keep existing sizes as they are | F4, F5 on `sm`, `default` and `lg` |
| F6: the 16px label on `xl` | F6 on `lg` |
| F11: stories for all eight sizes, icons with text, and a long label | F8, F9, F10, F13: new states and variant styling |
| F12: `data-icon` gets a story on `xl` | |

**Questions for the design round:**
- How does a long `xl` label stay readable: wrap to two lines, or something else?
- Wrapping means the 48px height becomes a minimum. Is a taller `xl` acceptable?

## Also found

MVDS Core's `link` Button is underlined at rest in `default` and `lg`, but not in `sm`. The
code underlines only on hover, and `button.figma.mjs` says so too. `check:figma` doesn't
catch it. Nothing in Core was changed.

## Status

Ready for founder review. The next Figma round (`02.0`) waits on approval of this summary.
