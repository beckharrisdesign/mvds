## 1. User outcomes (from spec scenarios)

- [x] 1.1 Builder can write `text-warning` and `bg-warning text-warning-foreground` in a story and see the mode's own authored color in light and dark, with no hardcoded color (*Warning is a token in both modes*)
- [x] 1.2 Builder runs `npm run check:contrast` and sees every warning pairing reported in light and dark (foreground on solid, on background, on card, on its own tint), and the gate fails if any falls under 4.5:1 (*Warning passes AA wherever it is used as text*)
- [x] 1.3 Builder renders a warning Badge beside the success / neutral / destructive badges and it reads as one set, passes a11y in light and dark, and uses only tokens (*Badge can show a warning status*)
- [x] 1.4 Builder renders a limit-reached notice as a warning Callout with title, body and icon; the treatment is tokens only, text passes AA, and the meaning does not rest on color alone (*An alert-shaped block can carry a warning*)
- [x] 1.5 Builder renders a Field with a warning and it is announced without `aria-invalid`; with both a warning and an error, only the error shows and `aria-invalid` is set (*A form field can carry a non-blocking warning*)

## 2. Preview (Storybook)

- [x] 2.1 `src/foundations/color.stories.tsx` shows `warning` / `warning-foreground` in the status set (light + dark)
- [x] 2.2 `src/components/ui/badge.stories.tsx` adds `warning` to the status row, with icon + word (not hue alone), per 02.0
- [x] 2.3 `src/components/blocks/blocks.stories.tsx` adds a `Callout tone="warning"` limit-reached story: cause + next step, primary action + `outline` secondary (design Decision 4, option a), body in `text-foreground` only (Decision 3)
- [x] 2.4 `src/components/forms/field.stories.tsx` adds `Warning` and `WarningAndError` stories; the second has a play test asserting error wins and `aria-invalid="true"`, and the first asserts no `aria-invalid` and the message is in `aria-describedby`
- [x] 2.5 Preview via `npm run storybook`, both modes

## 3. Implementation

- [x] 3.1 `src/index.css`: `--warning: oklch(0.54 0.14 62)` / `--warning-foreground: oklch(0.985 0 0)` in `:root`; `oklch(0.8 0.15 75)` / `oklch(0.205 0 0)` in `.dark`; `--color-warning` / `--color-warning-foreground` in `@theme`
- [x] 3.2 Tint compositing as a pure function in `scripts/lib/` (e.g. `compositeTint(fg, bg, alpha)`), with a co-located `*.test.mjs` case that fails without it: a pairing that passes on the solid background but fails on its tint (the bug: tint pairs were never gated)
- [x] 3.3 `scripts/check-contrast.mjs`: add `warning-foreground`/`warning`, `warning`/`background`, `warning`/`card`, and tint pairs `warning` on `warning`@10% (light) / @15% (dark), plus `success` on its tint (4.502 today, previously ungated). Read what the gate prints, not just its exit code
- [x] 3.4 `src/components/ui/badge.tsx`: `warning` variant `border-transparent bg-warning/10 text-warning dark:bg-warning/15`, matching the other status variants
- [x] 3.5 `src/components/blocks/callout.tsx`: `tone?: "default" | "warning"`; warning = warning tint fill, 4px `border-warning` inline-start edge, icon in `text-warning`; content stays `text-foreground`; no margins, gap only
- [x] 3.6 `src/components/forms/field.tsx`: `warning?: string`; precedence error > warning > help; warning text `text-warning`, wired through `aria-describedby`, **no** `aria-invalid` and **no** `role="alert"`
- [x] 3.7 `figma/conventions.mjs`: add `warning` to the `tints` mapping members (design Decision 5)
- [x] 3.8 MVDS Core token sync (founder approved 2026-12-15): add `Color/warning`, `Color/warning-foreground`, `Color/warning-tint` (light + dark) via the `mvds-figma-token-sync` skill; update `figma/figma.lock.json` from what Figma actually holds after the sync
- [x] 3.9 Remove the hand-mirrored local "Proposed — not in MVDS Core" collection from the HF file `r9AKGGSkbWrl1njlV6hQkb` and rebind 02.0 to Core's variables (it was only allowed while the token was unshipped)
- [x] 3.10 `AGENTS.md`: status set becomes success / neutral / **warning** / destructive, with the meaning rule (warning = attention, can still continue; destructive = blocked or lost) and "not hue alone"
- [x] 3.11 `CHANGELOG.md`: Unreleased entry naming this PR (for `check:release`)

## 4. QA

- [x] 4.1 Manual walkthrough of §1 in Storybook, light and dark (founder)
- [x] 4.2 `npm run build`, `check:contrast`, `check:principles`, `check:deps`, `check:figma`, `check:release`
- [x] 4.3 `npm test` (gate scripts, then every story in Chromium + axe, light + dark)
- [x] 4.4 Chromatic: new stories show as additions only; existing baselines unchanged

## Apply notes (2026-12-15)

- **Found by the new tint gate:** destructive text on its dark `/20` tint measured 4.13:1 on the terracotta dark card. Badge's destructive dark tint is now `/15`, matching success and warning. Button's destructive variant still tints at `/20`–`/30` and is not gated; left as an open finding.
- **Found by the full token compare:** Figma's `Color/muted-foreground` (light) was still the pre-AA value `oklch(0.556 0 0)`. Fixed to `0.545` in the same sync.
- **Not mirrored:** Callout `tone` and Field `warning` have synthetic axes in their Figma manifests and were not added to Core. Follow-up if wanted.
- **Local story run blocked:** the container's Chromium does not match the pinned Playwright, so `npm test` ran the 155 gate-script tests (pass) and the story run is CI's `build-and-test`.

## Close-out (2026-12-15)

- §1 outcomes: each is asserted by a story or gate that ran green in CI on the merged head (`check:contrast` tint pairs; Badge/Callout/Field play tests and axe, light + dark). Katy approved the 12 Chromatic changes and merged #148; her go-ahead to archive stands in for a separate §1 walkthrough.
- 3.9: after Katy published MVDS Core, 86 warning paints in the add-warning-token Figma file were rebound to Core's variables (imported by key) and the local "Proposed" collection was deleted.
- 4.3: the container could not run stories locally (Chromium ≠ Playwright pin); CI `build-and-test` ran `test:light` and `test:dark` (28 files each) green.
