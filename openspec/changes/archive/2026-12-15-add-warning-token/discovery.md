# add-warning-token — discovery

## As-is (0.0)

> The current surface. The `0.0 As is` page was drawn with the proposal's Figma
> round. The eval never saw `01.0`.

| Item | Value |
| --- | --- |
| Storybook story (eval target) | None. MVDS has no warning surface yet. The eval target is SSO's shipped amber code (verbatim excerpts, 12 sites in 7 files), packed with the Tailwind hex values. |
| Figma `0.0 As is` page | [add-warning-token](https://www.figma.com/design/r9AKGGSkbWrl1njlV6hQkb), page `0.0 As is` (`0:1`), frame `As is — SSO amber (experiment-hub)` (`1:2`). SSO doesn't consume MVDS, so its amber is hand-mirrored as reference. |
| Scope note | Every place SSO renders amber: quota banners (Home, AddSeedForm, Pricing, PhotoRail), the required-field line, batch-import queued status and Retry, admin kill-rule pills and warn values, the Profile usage meter. |

## Eval (0.5)

> Produced by an isolated subagent that saw only the surface excerpts and the
> rubric (the 14 `principles.config.mjs` records with an `evalLens`). No
> proposal, no `01.0`. Contrast was measured, not estimated. Line numbers are
> ±1 (counted from excerpt starts). The ledger below is the subagent's,
> condensed only in wording.

**Measured contrast.** amber-800 on amber-50 6.84 ✅ · amber-700 on amber-50
4.84 ✅ · amber-700 on white 5.02 ✅ · **amber-600 on white 3.19 ❌** · amber-600
on amber-50 3.07 ❌ · amber-600 on `#f3f4f6` 2.89 ❌ · amber-300 border on white
1.44 (non-text ❌) · amber-200 border on amber-50 / page 1.20 / 1.13 ❌ ·
amber-50 surface on page 1.06 · **amber-500 bar on gray-200 1.73 ❌** · amber-500
vs green-600 1.53 · **white on `#16a34a` 3.30 ❌** · red-600 on red-50 4.41 ❌ ·
gray-500 on gray-100 4.39 ❌ · `#99a1af` on white 2.60 ❌.

The rubric has no accessibility/contrast record, so contrast findings carry
"none", with the nearest lens named.

| # | Violation | Rubric item (record id) | Predicted consequence | Severity |
| --- | --- | --- | --- | --- |
| F1 | Required-field message is `text-amber-600` on white, 3.19:1 (`AddSeedForm.tsx:1535`). It's the only feedback on a blocked save. | none: contrast (near: error-recovery) | Low-vision users can't read why Save did nothing. They retry or abandon. | high |
| F2 | A validation **error** is styled in the same amber as quota **warnings** (`AddSeedForm.tsx:1535` vs `HomeClient.tsx:249`). | consistency-and-standards | Reads as a soft caution, not "this blocked your save". | medium |
| F3 | Required fields are reported only after submit, in the bottom bar, not tied to the inputs. | error-prevention | Users find the requirement late, far from the field. | medium |
| F4 | "N queued (AI limit)" count is amber-600: 3.19 on white, 2.89 on page (`BatchImport.tsx:344`). | none: contrast (near: visibility-of-system-status) | The one count that explains stalled items is the least legible. | medium |
| F5 | Queued-item message is `text-xs` amber-600, 3.19:1 at 12px (`BatchImport.tsx:617`). | none: contrast (near: error-recovery) | Good recovery copy many users can't read. | medium |
| F6 | Retry buttons: amber-600 text (3.19 / 3.07 hover), amber-300 border 1.44 (`BatchImport.tsx:470, 505`). | none: contrast (near: consistency-and-standards) | The main recovery action is hard to read and its edge disappears. | medium |
| F7 | Retry stays enabled while the AI quota is exhausted. There's no reset date in BatchImport. | error-prevention | An action that can't succeed is offered as if it could. | medium |
| F8 | One amber look carries five meanings: quota reached, invalid input, "ambiguous" kill-rule result, a plan note, a generic `warn` value. | consistency-and-standards | Amber stops meaning anything. That costs the quota banners most. | medium |
| F9 | The AI quota has four names: "AI extraction limit", "AI completions", "AI limit", "Auto Entry". | recognition-rather-than-recall | Users must work out that these are one counter. | medium |
| F10 | "seeds" (Home banner) vs "seed packets" (Profile, Pricing). | match-system-and-real-world | "50 seeds" reads as a tiny limit to a gardener. | low |
| F11 | The same limit message comes in four layouts (inset card, edge strip, overlay, Pricing card). The reset date is sometimes missing, and sometimes `#99a1af` at 2.60. | consistency-and-standards | One fact reads differently per screen. | low |
| F12 | The banner says "Upgrade **or remove some**", but only Upgrade is a control (`HomeClient.tsx:251`). | error-recovery | The free path is named but has no next step. | medium |
| F13 | Profile marks at-limit only by switching the bar from green to amber-500 (1.53:1 between them, 1.73 on the track). No word or icon (`Profile.tsx:675, 690`). | visibility-of-system-status | Colour-blind and low-vision users can't see the at-limit state. | medium |
| F14 | The PhotoRail notice overlays the packet photo, can't be dismissed, and has a 10px reset date (`PhotoRail.tsx:89, 94`). | user-control-and-freedom | It covers the photo exactly when the user must read it by hand. | medium |
| F15 | The "Upgrade now" CTA in every amber banner is white on `#16a34a`, 3.30:1. | none: contrast (near: error-recovery) | The exit from every quota state fails AA. | medium |
| F16 | Banner surface has almost no edge: amber-50 on page 1.06, border 1.13–1.20. | aesthetic-and-minimalist-design | The notice reads as floating text. Its weight rests entirely on the amber-800 copy. | low |
| F17 | KillRulePill: 10px uppercase. Negative (4.41) and abort (4.39) fail AA. | none: contrast (near: consistency-and-standards) | The "stop" outcomes are the hardest to read. | low (internal) |
| F18 | KillRulePill keys `neutral` but labels it "ambiguous". An unknown `type: string` renders a blank pill. | declarations-must-resolve | A new or misspelt rule type silently renders empty. | low |
| F19 | Admin `warn` values are signalled by amber-700 text only (3.53:1 vs normal text), no icon or word. The label column is fixed `w-36`. | scale-to-the-data | Warned values are distinguishable only by hue. Long labels crowd. | low |
| F20 | "Launch when Phase 1 shows signal", a plan note, wears warning amber. | aesthetic-and-minimalist-design | A neutral note competes with real warnings (see F8). | low |
| F21 | The Pricing banner hardcodes "unlimited" seed packets. Home reads `usage.seedLimit`. | declarations-must-resolve | A plan claim no code checks. | low |
| F22 | A dead `${isEditMode ? "" : ""}`, and padding overridden on the same element. | outputs-need-readers | Dead output misleads the next editor. | low |
| F23 | Long banner sentences beside a `shrink-0` button, and a `text-xs` notice in a narrow rail. Likely runts (unmeasured). | no-runts | A stranded last word makes the banner look broken. | low |
| F24 | "Upgrade for more" never says how much more. | help-and-documentation | Users can't weigh the upgrade where they hit the wall. | low |
| F25 | Skip is icon-only ✕, gray-400 at 2.54:1, with no visible undo. | user-control-and-freedom | Accidental skips are easy, and recovery is unclear. | low |

**Per-rubric summary (0–3, colour only):** visibility-of-system-status 2 ·
match-system-and-real-world 1 · user-control-and-freedom 2 ·
consistency-and-standards 1 · error-prevention 1 ·
recognition-rather-than-recall 1 · flexibility-and-efficiency-of-use 2 ·
aesthetic-and-minimalist-design 2 · error-recovery 2 · help-and-documentation 1
· no-runts 2 · scale-to-the-data 2 · declarations-must-resolve 1 ·
outputs-need-readers 1.

**Open questions the eval couldn't settle:** does the PhotoRail notice carry a
CTA? Is the add-seed control disabled at the seed limit? Can a skipped item be
undone? Is the paid tier really unlimited? What are the real breakpoint widths
(F23)?

**Figma `0.5 Eval` page:** [add-warning-token](https://www.figma.com/design/r9AKGGSkbWrl1njlV6hQkb), page `0.5 Eval` (`9:2`). It holds a duplicate of the as-is frame with finding numbers pinned per specimen, plus an Eval Summary board. This is an annotation layer; this markdown is canonical.

## Eval Summary (0.6)

> Generation input for the conditioned design rounds. The subagent's summary
> comes first, verbatim in substance. The MVDS/SSO split after it is mine, and
> it's what design.md answers row by row.

**Top issues to fix** (eval):
1. Amber-600 text fails AA everywhere it appears (3.19 on white, 2.89 on page): the required-field line, queued status, queued count, Retry (F1, F4–F6).
2. The white "Upgrade now" CTA on `#16a34a` fails at 3.30. It's the exit from every quota state (F15).
3. One colour, five meanings, and a validation error styled as a warning (F2, F8, F20).
4. Profile's at-limit state is colour-only (1.53:1) on a bar that fails non-text contrast (F13).
5. The AI quota has four names. Seeds vs packets (F9, F10).
6. Actions that can't succeed stay live: Retry at quota, "remove some" with no control (F7, F12).
7. The PhotoRail notice covers the photo the user must now read, and can't be dismissed (F14).

**Tradeoffs worth preserving** (eval):
- amber-800 on amber-50 body copy (6.84:1) is the legible core of every banner.
- The queued-item copy, "AI limit reached — enter manually now or retry later", names the cause and gives two next steps. It's the model.
- Degrade, don't block: the batch import keeps working when the quota runs out.
- Real numbers in the Home banner, driven by `usage.seedLimit`.
- Reset dates shown at the point of friction.
- `?reason=seeds|ai` carries context into Pricing.
- Specific validation copy names exactly which field is missing.
- `break-words` and `flex-wrap` already handle long values.

**Don't-breaks** (eval):
- `?reason=` routing and the Pricing banners that depend on it.
- The gating conditions that decide which state shows when.
- Queued stays distinct from needs-review, and Edit stays beside Retry and Skip.
- A seed count over the limit still reads correctly. The bar clips at 100%.
- The kill-rule outcomes stay visually distinct from one another.

**What MVDS can answer vs. what's SSO's own** (my split, for design.md):

| MVDS's job in this change (the token + three surfaces) | SSO migration's job (experiment-hub, later) |
| --- | --- |
| F1/F4–F6: a warning **text** value that passes AA on background, card and its own tint, at caption size | F3, F7, F12: validation timing, Retry gating, a "remove some" control |
| F2/F8/F20: a stated **meaning** for warning (vs destructive vs neutral), in AGENTS.md and the stories, so error and "pending" don't borrow it | F9/F10/F24: naming the quota, seeds vs packets, "how much more" |
| F13/F19: warning must not rely on **hue alone**: icon or word on every surface | F14: PhotoRail overlay placement and dismiss |
| F16: the tint surface needs a **visible edge** (or doesn't need one, stated) | F15/F17: SSO's green CTA and admin pills (not warning) |
| Preserve: a warning block that carries **title + body + a next step** (cause and action), not text alone | F18/F21/F22/F23: code hygiene and copy in SSO |
| Preserve: Field warning stays **distinct from error** and non-blocking (the degrade-don't-block pattern) | |

## Status

Ready for founder review. Design (`02.0`) waits on approval of this summary.
