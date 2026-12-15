## 1. User outcomes (from spec scenarios)

- [ ] 1.1 Builder can write `text-warning` and `bg-warning text-warning-foreground` in a story and see the mode's own authored color in light and dark, with no hardcoded color (*Warning is a token in both modes*)
- [ ] 1.2 Builder runs `npm run check:contrast` and sees every warning pairing reported in light and dark (foreground on solid, on background, on card, on its own tint), and the gate fails if any falls under 4.5:1 (*Warning passes AA wherever it is used as text*)
- [ ] 1.3 Builder renders a warning Badge beside the success / neutral / destructive badges and it reads as one set, passes a11y in light and dark, and uses only tokens (*Badge can show a warning status*)
- [ ] 1.4 Builder renders a limit-reached notice as a warning Callout with title, body and icon; the treatment is tokens only, text passes AA, and the meaning does not rest on color alone (*An alert-shaped block can carry a warning*)
- [ ] 1.5 Builder renders a Field with a warning and it is announced without `aria-invalid`; with both a warning and an error, only the error shows and `aria-invalid` is set (*A form field can carry a non-blocking warning*)

## 2. Preview (Storybook)

- [ ] 2.1 `src/foundations/color.stories.tsx` shows `warning` / `warning-foreground` in the status set (light + dark)
- [ ] 2.2 `src/components/ui/badge.stories.tsx` adds `warning` to the status row, with icon + word (not hue alone), per 02.0
- [ ] 2.3 `src/components/blocks/blocks.stories.tsx` adds a `Callout tone="warning"` limit-reached story: cause + next step, primary action + `outline` secondary (design Decision 4, option a), body in `text-foreground` only (Decision 3)
- [ ] 2.4 `src/components/forms/field.stories.tsx` adds `Warning` and `WarningAndError` stories; the second has a play test asserting error wins and `aria-invalid="true"`, and the first asserts no `aria-invalid` and the message is in `aria-describedby`
- [ ] 2.5 Preview via `npm run storybook`, both modes

## 3. Implementation

- [ ] 3.1 `src/index.css`: `--warning: oklch(0.54 0.14 62)` / `--warning-foreground: oklch(0.985 0 0)` in `:root`; `oklch(0.8 0.15 75)` / `oklch(0.205 0 0)` in `.dark`; `--color-warning` / `--color-warning-foreground` in `@theme`
- [ ] 3.2 Tint compositing as a pure function in `scripts/lib/` (e.g. `compositeTint(fg, bg, alpha)`), with a co-located `*.test.mjs` case that fails without it: a pairing that passes on the solid background but fails on its tint (the bug: tint pairs were never gated)
- [ ] 3.3 `scripts/check-contrast.mjs`: add `warning-foreground`/`warning`, `warning`/`background`, `warning`/`card`, and tint pairs `warning` on `warning`@10% (light) / @15% (dark), plus `success` on its tint (4.502 today, previously ungated). Read what the gate prints, not just its exit code
- [ ] 3.4 `src/components/ui/badge.tsx`: `warning` variant `border-transparent bg-warning/10 text-warning dark:bg-warning/15`, matching the other status variants
- [ ] 3.5 `src/components/blocks/callout.tsx`: `tone?: "default" | "warning"`; warning = warning tint fill, 4px `border-warning` inline-start edge, icon in `text-warning`; content stays `text-foreground`; no margins, gap only
- [ ] 3.6 `src/components/forms/field.tsx`: `warning?: string`; precedence error > warning > help; warning text `text-warning`, wired through `aria-describedby`, **no** `aria-invalid` and **no** `role="alert"`
- [ ] 3.7 `figma/conventions.mjs`: add `warning` to the `tints` mapping members (design Decision 5)
- [ ] 3.8 MVDS Core token sync (founder approved 2026-12-15): add `Color/warning`, `Color/warning-foreground`, `Color/warning-tint` (light + dark) via the `mvds-figma-token-sync` skill; update `figma/figma.lock.json` from what Figma actually holds after the sync
- [ ] 3.9 Remove the hand-mirrored local "Proposed — not in MVDS Core" collection from the HF file `r9AKGGSkbWrl1njlV6hQkb` and rebind 02.0 to Core's variables (it was only allowed while the token was unshipped)
- [ ] 3.10 `AGENTS.md`: status set becomes success / neutral / **warning** / destructive, with the meaning rule (warning = attention, can still continue; destructive = blocked or lost) and "not hue alone"
- [ ] 3.11 `CHANGELOG.md`: Unreleased entry naming this PR (for `check:release`)

## 4. QA

- [ ] 4.1 Manual walkthrough of §1 in Storybook, light and dark (founder)
- [ ] 4.2 `npm run build`, `check:contrast`, `check:principles`, `check:deps`, `check:figma`, `check:release`
- [ ] 4.3 `npm test` (gate scripts, then every story in Chromium + axe, light + dark)
- [ ] 4.4 Chromatic: new stories show as additions only; existing baselines unchanged
