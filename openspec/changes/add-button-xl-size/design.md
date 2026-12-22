> # 🎨 REVIEW IN FIGMA
>
> ## 👉 [Open the updated proposal](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=14-29)
>
> Page: **`02.0 Propose: add-button-xl-size update`**, light and dark side by side

# add-button-xl-size — design

## Context

Discovery found that no Button size suits touch, that apps patch this in different ways, and
that long labels run off a phone screen. Katy approved it on 2026-12-22 and decided that `xl`
wraps long labels.

## Goals / Non-Goals

**Goals:**

- `xl` and `icon-xl` at 48px, in every variant, light and dark.
- A long `xl` label stays readable on a 320px screen.

**Non-Goals:**

- Changing any existing size, including how it handles long labels.
- The focus ring, selected and busy states, link underline and 2px height mismatch (F7 to F10, F13).
- Moving the experiments over, or syncing MVDS Core.

## User flow / IA

None. An app picks the size with one prop.

## Visual design / Figma

| Item | Value |
| --- | --- |
| Primary file URL | [add-button-xl-size](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te) |
| As-is page / frames | `0.0 As is`: `As is: Button sizes` (`2:178`), `As is: variants, focus and long labels` (`8:13`) |
| Rough round | `01.0 Propose: add-button-xl-size` (`2:226`) |
| Proposed page / frames | `02.0 Propose: add-button-xl-size update` (`14:29`): `Propose: Button xl (light)` (`14:30`), `Propose: Button xl (dark)` (`14:188`) |
| Eval Delta page | [`02.5 Eval Delta`](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=15-29) (`15:29`) |
| Libraries / version | MVDS Core, published library: Tokens, Scales, Button, text styles. The library is added to the file. The three-collection listing check in `rules/figma.mdc` returns empty here, so it couldn't confirm that |
| Breakpoints | 320px for long labels and app examples. Button has no breakpoint behavior |
| Status | ready for apply, approved by Katy on 2026-12-22 |

**Reference values:** Core has no `xl` or `icon-xl` yet, so those buttons are built by hand from
Core's tokens. Line breaks in the long labels are typed in to match the browser.

### The two sizes

| | `xl` | `icon-xl` |
| --- | --- | --- |
| Height | 48px minimum, grows when the label wraps | 48px |
| Width | Fits the label, never wider than its container | 48px |
| Side padding | 32px, or 24px on an icon's side | none |
| Top and bottom padding | 8px | none |
| Label | 16px (`text-body`), medium weight | none |
| Icon and gap | 16px icon, 8px gap | 16px icon |

### Measured in the browser

From a scratch copy of the component, outside this repo:

| Case | Result |
| --- | --- |
| One-line `xl`, every variant | 48px tall |
| Long label, 320px container | 2 lines, 69px tall |
| Long label, 320px screen with 24px margins | 3 lines, 95px tall, no sideways scroll |
| Continue / Back in two columns on that screen | One line each, 48px |
| Long `xl` beside an `icon-xl` in a row that can't wrap | `xl` shrinks and wraps, and both fit |
| Existing sizes | 24, 32 and 40px, as today |
| Buttons with `min-h-11` or `min-h-12` | 44 and 48px, as today |

## Eval Summary → Proposal

| 0.6 item | How the proposal addresses it |
| --- | --- |
| 1. No touch size, and patches disagree (F1, F2, F3) | `xl` and `icon-xl` give apps one named 48px size |
| 2. Long labels overflow (F4, F5) | `xl` wraps and grows. Existing sizes keep one line, as the approved specs require |
| 3. Weak or missing states (F7, F8, F9) | Not in this change |
| 4. `lg` has little emphasis (F6) | `xl` has a 16px label. `lg` stays as it is |
| 5. Stories miss all this (F11) | Stories for all eight sizes, both new sizes in every variant and disabled, icons with text, focus, and long labels |

**Don't-breaks:** `data-slot`, `className`, `style` and `asChild` work as before. Every new class
sits inside the two new size options, so existing sizes can't change.

**Rough round → conditioned round:** `02.0` keeps the 48px height, 32px padding and 16px label. It
drops the 14px label option, which was rejected with the proposal. It adds wrapping (item 2), all
six variants, disabled, icons with text and dark mode (item 5).

## Eval Delta (1.5)

> Isolated subagent: rubric, baseline findings and the prototype's code and renders. No
> proposal, specs or Figma. Condensed in wording only.

| 0.5 finding | Disposition | Note |
| --- | --- | --- |
| F1 | addressed | Both new sizes measure 48px |
| F2 | partly addressed | One shared size is possible. The apps still have to switch |
| F3 | partly addressed | `xl` is a true name for 48px. A patched `lg` keeps its 14px label |
| F4 | partly addressed | `xl` wraps. Smaller sizes don't, by the approved spec |
| F5 | partly addressed | `xl` grows. Smaller sizes stay fixed |
| F6 | partly addressed | 16px label on `xl`. `lg` is unchanged |
| F7 | deliberately preserved | Focus ring, out of scope |
| F8 | deliberately preserved | Selected look, out of scope |
| F9 | deliberately preserved | Busy state, out of scope |
| F10 | deliberately preserved | Link underline, out of scope |
| F11 | partly addressed | The build also updates the old `Sizes` story and size control, and adds a focus story |
| F12 | partly addressed | Icons with text get a story on `xl`. Button-group rules still have none |
| F13 | deliberately preserved | 2px height mismatch, out of scope |
| **N1** (high) | new → **fixed** | Words like "Continue" could split in a narrow column. Whole words now stay together |
| **N2** (medium) | new, kept | 32px padding makes rows wrap sooner on small phones. See Risks |
| **N3** (medium) | new → **fixed** | `xl` couldn't shrink beside a neighbor. Now it can |
| **N4** (low) | new, kept | When the label wraps, a trailing arrow sits at the button's far edge |
| **N5** (low) | new, deliberate | Wrapped labels align left when there's an icon, so a leading icon stays next to its text |
| **N6** (low) | new, kept | The icon stays 16px, as the approved spec says |
| **N7** (low) | new, kept | `icon-xl` stays 48px beside a taller, wrapped `xl` |
| **N8** (low) | new → in the build | The size comment in `button.tsx` needs the new sizes |

No baseline finding regressed. N1 and N3 were fixed and measured after the evaluation, and the
evaluator hasn't seen the fixes.

## Decisions

1. **48px is a minimum for `xl`.** A fixed height can't hold a second line. One-line labels are
   still exactly 48px.
2. **Wrap to as many lines as the label needs.** The sample label takes two lines in 320px and
   three on a 320px screen with margins. Capping it at two would hide words.
3. **Whole words stay together.** A single word too wide for the button spills into the
   padding, and an extremely long one could still run past it. *Rejected:* breaking anywhere, which could split "Continue".
4. **Only `xl` wraps.** *Rejected:* wrapping every size, because it could change buttons already
   on screen.
5. **No new tokens or dependencies.** Both sizes use existing spacing and type.
6. **Core can trail the code.** `npm run check:figma` passed in the scratch copy with both sizes in
   Button's manifest and none in Core. Core gets them at the next sync Katy asks for.

**Spec updated to match decision 1:** `xl` is "at least 48px, exactly 48px on one line".

**Draft classes**, for the build:

```ts
xl: "h-auto min-h-12 max-w-full shrink gap-2 px-8 py-2 text-body font-medium text-center text-balance whitespace-normal wrap-break-word has-data-[icon]:text-left has-data-[icon=inline-end]:pr-6 has-data-[icon=inline-start]:pl-6",
"icon-xl": "size-12",
```

## Risks / Trade-offs

- **Wider rows on small phones.** Save, Split and Clear take two rows at 320px. An app that needs
  one row can keep its current buttons or use a smaller size.
- **Uneven rows.** A wrapped `xl` is taller than its neighbors. Short labels avoid it.
- **Input stops at 40px.** Its comments say it matches Button's sizes, so the build narrows that
  to `sm`, `default` and `lg`.
