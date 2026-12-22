# add-button-touch-size: tasks

> **Building toward: [`02.0 Propose: add-button-touch-size update`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=25-190)**

## 1. User outcomes (from spec scenarios)

- [ ] 1.1 Builder picks `xl` in any of the six variants, even with a one-letter label, and gets a button 48px tall and at least 48px wide, with `lg`'s padding and text size (*Builder picks xl in any variant*)
- [ ] 1.2 Builder puts an icon before or after an `xl` label and the button stays 48px tall, with 8px between them and 16px of padding on the icon's side (*Builder puts an icon beside an xl label*)
- [ ] 1.3 Builder makes a link look like an `xl` button and the whole 48px height can be tapped (*Builder makes a link look like an xl button*)
- [ ] 1.4 Builder places a labelled `icon-xl` button beside an `xl` one and gets a 48 × 48px button of the same height, with a 16px icon (*Builder places an icon-xl button beside an xl button*)
- [ ] 1.5 Builder upgrades and every button already in use keeps its size, including buttons with no size set (*Existing buttons are unchanged after the upgrade*)
- [ ] 1.6 Builder finds both touch sizes in Storybook's Sizes story and size control, and they measure 48px in light and dark (*Storybook shows and measures both touch sizes*)
- [ ] 1.7 Someone who shrinks a touch size to 40px sees `npm test` fail with the measured size and the expected 48px (*Someone shrinks a touch size*)
- [ ] 1.8 Someone who leaves a new size out of Button's Figma manifest sees `npm run check:figma` fail and name it (*Figma check covers the new sizes*)

## 2. Preview (Storybook)

All in `src/components/ui/button.stories.tsx`. Preview with `npm run storybook`.

- [ ] 2.1 Size control lists all eight sizes. The Playground shows a labelled icon when an icon size is picked, so text never spills out
- [ ] 2.2 **Sizes:** all eight sizes, each text size above its icon-only twin, with the line on which size to pick. Measures `xl` and `icon-xl`, and the six existing sizes
- [ ] 2.3 **Touch sizes** (new): `xl` and `icon-xl` in all six variants, a one-letter label, and a link. Measures every one
- [ ] 2.4 **With icons** (new): icon then label, label then icon, and an icon-only button with its `aria-label`. Measures padding, gap and icon size. The text says padding tightens at every size except `sm`

## 3. Implementation

- [ ] 3.1 `src/components/ui/button.tsx`: add `xl` (`h-12 gap-2 px-6`, icon-side padding as on `lg`) after `lg`, and `icon-xl` (`size-12`) after `icon-lg`. No other class changes
- [ ] 3.2 `figma/components/button.figma.mjs`: add both sizes in the same order as code, with 48px bound to `space-48`. Leave `figma/figma.lock.json` alone, because it records what Figma holds and there's no sync here
- [ ] 3.3 Correct the text that gives Button's heights as 24/32/40: comments in `button.tsx` and `src/index.css`, and the height lists in `AGENTS.md` and `src/components/ui/CLAUDE.md`
- [ ] 3.4 `input.tsx` and `input.stories.tsx`: say Input matches Button up to `lg`, and has no 48px size yet
- [ ] 3.5 `CHANGELOG.md`: an Added entry under Unreleased naming #153
- [ ] 3.6 Regenerate the manifest snapshot through `npm run build`, and commit it only if its contents changed

## 4. QA

- [ ] 4.1 `npm run build`, `check:contrast`, `check:principles`, `check:deps`, `check:figma`, `check:release`, reading what each one says
- [ ] 4.2 `npm test`: gate scripts, then every story in light and in dark
- [ ] 4.3 Prove 1.7: set `xl`, then `icon-xl`, to 40px in a scratch copy, and record the failure message for each
- [ ] 4.4 Prove 1.8: leave each new size out of the manifest in a scratch copy, and record the message
- [ ] 4.5 Chromatic: Sizes is the only existing story that changed, and Touch sizes and With icons are new. Katy approves the changes
- [ ] 4.6 Walk through section 1 in Storybook, light and dark (Katy)
- [ ] 4.7 Rename the PR to `feat(button): …`, update its description, and mark it ready once checks are green. Katy approves and merges

## 5. After merge

- [ ] 5.1 **Release, when Katy says go:** its own PR rolls Unreleased into the next minor version (0.7.0) and moves the starter's version pin. That also ships the `warning` work from #148. Tag it once merged
- [ ] 5.2 Update `add-component-manifests` (PR #150): this change has landed, and `button.manifest.mjs` has to carry both sizes
- [ ] 5.3 Archive this change

**Not in this list:** the focus and hover contrast change, `Input` and `Select` sizes, the
experiment-hub swap, and the MVDS Core sync. Each needs its own go-ahead.
