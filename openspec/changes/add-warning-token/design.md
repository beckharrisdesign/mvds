## Context

MVDS's status set is success / neutral / destructive. Experiments reach for
`amber-*` when they mean "heads up". Simple Seed Organizer (SSO) is the as-is
reference, and its amber fails AA at 3.19:1 and carries five meanings
(discovery F1, F8). This change adds `warning` and its three surfaces. It's
the first change run under the proposal-time Figma round (#147), so this
document also records what the eval changed about the rough `01.0`.

## Goals / Non-Goals

**Goals:**

- A `warning` / `warning-foreground` pair, light + dark, text-safe on
  background, card and its own tint, and gated by `check:contrast`.
- One stated meaning: *needs attention, nothing is lost, the user can
  continue*. Blocked → destructive. Informational or pending → neutral.
- Badge, Callout and Field treatments where warning never rests on hue alone.

**Non-Goals:** an Alert component, an `info` token, a `warning-1…5` gradation,
the SSO migration, and fixing SSO's app behaviour (Retry gating, quota naming,
overlay placement). Those are the "out of scope" rows in the delta below.

## User flow / IA

No flow. A builder picks a status by what happens next (the "Which status?"
strip on `02.0`):

| The user… | Status | SSO example, remapped |
| --- | --- | --- |
| can't continue until they fix it | `destructive` | "Name is required" (was amber) |
| can continue, but should know | `warning` | "AI limit reached · resets Jan 3" |
| needs no action | `neutral` | "Launch when Phase 1 shows signal" (was amber) |

## Visual design / Figma

| Item | Value |
| --- | --- |
| Primary file URL | [add-warning-token](https://www.figma.com/design/r9AKGGSkbWrl1njlV6hQkb) (`r9AKGGSkbWrl1njlV6hQkb`), scratch HF file |
| As-is page / frame | `0.0 As is` (`0:1`) / `1:2`. SSO's amber, hand-mirrored (SSO doesn't consume MVDS). |
| Rough round | `01.0 Propose: add-warning-token` (`5:29`), from proposal.md, not eval-conditioned |
| Eval | `0.5 Eval` (`9:2`) |
| Proposed page / frame | `02.0 Propose: add-warning-token update` (`11:8`), frames `Light` `11:9` / `Dark` `11:91` |
| Eval delta | `02.5 Eval Delta` (`13:2`) |
| Libraries / version | MVDS Core Tokens + Scales bound by key. Core is added to the file (team draft default; `get_libraries` confirms). The plugin listing API returns `[]` here, a false negative noted in proposal.md. `warning`, `warning-foreground` and `warning-tint` are in a local **Proposed — not in MVDS Core** collection, as reference until a founder-requested Core sync. Buttons are drawn from tokens, not Core instances. |
| Breakpoints | Storybook canvas. These are component specimens, not a page. |
| Status | ready for founder review |

## Eval Summary → Proposal

The 0.6 MVDS column, one row each.

| 0.6 item | How 02.0 answers it |
| --- | --- |
| F1/F4–F6: warning text fails AA | `warning` light `oklch(0.54 0.14 62)` / dark `oklch(0.8 0.15 75)`. Measured by the delta: 5.27 / 10.37 on background, **4.59 / 8.08 on its tint** at 12px. No warning-coloured *button*: recovery actions use primary/outline. |
| F2/F8/F20: amber means five things | The meaning strip, plus the AGENTS.md rule. Errors move to `destructive` (6.42 / 6.85 with a circle-alert icon). Plan notes move to `neutral`. |
| F13/F19: hue-only signals | Callout and Field always carry the triangle icon. Badge: **the word is required, the icon optional** (the label states the state). |
| F16: the notice has no edge | Callout `tone="warning"` adds a 4px `border-warning` inline-start edge: 4.59 vs tint, 5.27 vs page (clears 3:1 non-text). |
| Preserve: cause + when + next step | Callout content composes title, body (with reset date) and a `Button` row. No new `action` prop: children already allow it. |
| Preserve: warning ≠ error, non-blocking | Field `warning` prop: no `aria-invalid`, no `role="alert"`, linked by the existing `aria-describedby`. `error` wins when both are set. |

**Don't-breaks touched:** none of SSO's don't-breaks are MVDS code. The MVDS
one is that the existing Badge/Callout/Field APIs keep working as they are:
`tone` defaults to today's muted Callout, and `warning` is an optional prop.

**Rough round → conditioned round** (the trial's line):

- **Kept from 01.0:** the token values, Badge `warning` tint variant, Callout
  `tone="warning"`, the Field `warning` prop with icon and warning-bordered input.
- **Changed:**
  - The Callout gained an edge (F16) and a next-step button row (preserve: cause + action).
  - The Badge example gained an icon, and the rule "the word is required" (F13/F19).
- **Added (absent from 01.0):** the meaning strip (F2/F8/F20), and a side-by-side
  Field error, to show precedence and that errors are destructive (F1/F2).
- **Dropped:** nothing structural. The 01.0 solid-swatch row was replaced by the
  meaning strip.
- **Honest read:** the eval surfaced four things 01.0 missed: meaning, hue-only,
  edge, next step. But 02.0 is 01.0 *plus* those, not a different shape. That's
  closer to 🟢 on "eval found what the sketch missed", and ambiguous on "02.0
  really changed 01.0". One change can't tell anchoring from 01.0 being roughly
  right. A second change under the trial will.

## Eval Delta (1.5)

> Isolated subagent: rubric + baseline ledger + the 02.0 surface only. The full
> report is condensed here; every baseline finding is dispositioned.

| 0.5 finding | Disposition | Note |
| --- | --- | --- |
| F1 | addressed | The error is destructive, 6.42 / 6.85, with icon, `aria-invalid` and `role="alert"` |
| F2 | addressed | Separate tokens plus the strip. Warning vs destructive differ by only 1.22 lightness, so the icon and word carry it (N9) |
| F3 | addressed (pattern) | The message sits under its input. Validation timing is app behaviour |
| F4 | addressed | 5.27 on page, 4.59 on tint |
| F5 | addressed (narrowly) | 12px on tint is 4.59 (N3) |
| F6 | addressed | No warning-coloured buttons. The outline edge is weak on tint (N2) |
| F7 | out of scope | App logic |
| F8 | addressed | Three meanings, each exemplified |
| F9 | out of scope | App copy. The specimen itself splits the name (N6) |
| F10 | out of scope | Copy |
| F11 | addressed (pattern) | One Callout layout. Reset date at 17.24 |
| F12 | addressed (pattern) | The free path is a control. Weak edge (N2) |
| F13 | out of scope | No meter on this surface. The word rule states the principle |
| F14 | out of scope | App layout |
| F15 | addressed | Primary CTA 17.18 / 14.23 |
| F16 | addressed | The edge clears 3:1. The tint alone is 1.15 / 1.28 on the other three sides |
| F17 | addressed (if adopted) | 12px Failed badge 5.33 |
| F18 | out of scope | Is the Badge/Callout `tone` a closed union? Yes in code (cva variants / TS union) |
| F19 | out of scope | App styling |
| F20 | addressed | It's the neutral example now |
| F21–F25 | out of scope | App code and copy |
| **N1** | new → **fixed in 02.0** | Strip text clipped at the column. Now wraps (fill width) |
| **N2** | new | The outline "Enter by hand" border is 1.10 / 1.02 on the tint, so it barely reads as a button. See Decisions |
| **N3** | new | AA margins are thin: warning on tint 4.590, success on tint 4.502. Apply adds both pairs to `check:contrast` |
| **N4** | new | `muted-foreground` on warning tint is 4.32 and **fails**. See Decisions |
| **N5** | new → answered | The warning is linked by Field's existing `aria-describedby` (announced on focus), deliberately not a live region |
| **N6** | new | The specimen names the quota two ways. Stories will use one: "AI extraction limit" |
| **N7** | new → fixed | Specimen caption runt (Figma annotation, not product) |
| **N8** | new | Precedence ("error wins") gets a play-function test in the Field story |
| **N9** | new | With no icon, warning vs destructive badges separate mainly by hue. The required word covers it, and stories show icons |

No baseline finding regressed.

## Decisions

1. **Token values:** light `oklch(0.54 0.14 62)`, dark `oklch(0.8 0.15 75)`.
   Foregrounds `oklch(0.985 0 0)` / `oklch(0.205 0 0)`. Kept unless the gate disagrees.
2. **Contrast gate pairs** (N3): `warning-foreground`/`warning`, `warning`/
   `background`, `warning`/`card`, **and warning on its own tint**, plus success on
   its tint (it's at 4.502 today, ungated). That needs the gate to composite a
   tint. Apply adds that as a pure function in `scripts/lib/` with a failing case.
3. **No muted text inside a warning Callout** (N4): Callout content is
   `text-foreground` (it already is), and the story says so. The alternative,
   darkening `muted-foreground`, would ripple through every surface.
4. **Secondary action on a warning Callout** (N2): **open, founder's call.**
   (a) Keep `outline` and accept a weak edge (the label is 19.8:1). (b) Give
   `outline` a `bg-background` fill so the button reads as a chip on the tint
   (fill vs tint 1.15, still weak). (c) Use `ghost`/link style for the second
   action. Recommendation: **(a)** for now. It's Button's concern, not warning's,
   and the label carries it.
5. **`check:figma` tints (M5):** `bg-warning/10` needs either `warning` in the
   `tints` members (M2 then requires a `Color/warning-tint` in Core, so a Core
   sync) or a `notMirrored` reason. **Founder's call.** Recommendation: add it to
   `tints` and run the Core token sync in this PR, since the token is real and
   the sync is the documented path. A sync only happens on your explicit ask.
6. **API shape:** `Badge variant="warning"`, `Callout tone?: "default" | "warning"`,
   `Field warning?: string` (error > warning > help).

## Risks / Trade-offs

- Light warning is brown-leaning (`#a65700`). That's the price of AA on white and
  on its tint at 12px. A brighter amber fails F1 again.
- Warning vs destructive are close in lightness (N9). Meaning rides on icon + word,
  and the stories make that the default.
- Adding a tint-compositing check to `check:contrast` is new gate surface. Rule 3
  of AGENTS.md applies: it ships with a case that fails without it.
