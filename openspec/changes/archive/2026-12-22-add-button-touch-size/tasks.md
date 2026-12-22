# add-button-touch-size: tasks

> **Building toward: [`02.0 Propose: add-button-touch-size update`](https://www.figma.com/design/cx1LcO2MnaLgkRBgZYlcbv?node-id=25-190)**

## 1. User outcomes (from spec scenarios)

- [x] 1.1 Builder picks `xl` in any of the six variants, even with a one-letter label, and gets a button 48px tall and at least 48px wide, with `lg`'s padding and text size (*Builder picks xl in any variant*)
- [x] 1.2 Builder puts an icon before or after an `xl` label and the button stays 48px tall, with 8px between them and 16px of padding on the icon's side (*Builder puts an icon beside an xl label*)
- [x] 1.3 Builder makes a link look like an `xl` button and the whole 48px height can be tapped (*Builder makes a link look like an xl button*)
- [x] 1.4 Builder places a labelled `icon-xl` button beside an `xl` one and gets a 48 × 48px button of the same height, with a 16px icon (*Builder places an icon-xl button beside an xl button*)
- [x] 1.5 Builder upgrades and every button already in use keeps its size, including buttons with no size set (*Existing buttons are unchanged after the upgrade*)
- [x] 1.6 Builder finds both touch sizes in Storybook's Sizes story and size control, and they measure 48px in light and dark (*Storybook shows and measures both touch sizes*)
- [x] 1.7 Someone who shrinks a touch size to 40px sees `npm test` fail with the measured size and the expected 48px (*Someone shrinks a touch size*)
- [x] 1.8 Someone who leaves a new size out of Button's Figma manifest sees `npm run check:figma` fail and name it (*Figma check covers the new sizes*)

## 2. Preview (Storybook)

All in `src/components/ui/button.stories.tsx`. Preview with `npm run storybook`.

- [x] 2.1 Size control lists all eight sizes. The Playground shows a labelled icon when an icon size is picked, so text never spills out
- [x] 2.2 **Sizes:** all eight sizes, each text size above its icon-only twin, with the line on which size to pick. Measures `xl` and `icon-xl`, and the six existing sizes
- [x] 2.3 **Touch sizes** (new): `xl` and `icon-xl` in all six variants, a one-letter label, and a link. Measures every one
- [x] 2.4 **With icons** (new): icon then label, label then icon, and an icon-only button with its `aria-label`. Measures padding, gap and icon size. The text says padding tightens at every size except `sm`

## 3. Implementation

- [x] 3.1 `src/components/ui/button.tsx`: add `xl` (`h-12 gap-2 px-6`, icon-side padding as on `lg`) after `lg`, and `icon-xl` (`size-12`) after `icon-lg`. No other class changes
- [x] 3.2 `figma/components/button.figma.mjs`: add both sizes in the same order as code, with 48px bound to `space-48`. Leave `figma/figma.lock.json` alone, because it records what Figma holds and there's no sync here
- [x] 3.3 Correct the text that gives Button's heights as 24/32/40: comments in `button.tsx` and `src/index.css`, and the height lists in `AGENTS.md` and `src/components/ui/CLAUDE.md`
- [x] 3.4 `input.tsx` and `input.stories.tsx`: say Input matches Button up to `lg`, and has no 48px size yet
- [x] 3.5 `CHANGELOG.md`: an Added entry under Unreleased naming #153
- [x] 3.6 Regenerate the manifest snapshot through `npm run build`, and commit it only if its contents changed

## 4. QA

- [x] 4.1 `npm run build`, `check:contrast`, `check:principles`, `check:deps`, `check:figma`, `check:release`, reading what each one says
- [x] 4.2 `npm test`: gate scripts, then every story in light and in dark
- [x] 4.3 Prove 1.7: set `xl`, then `icon-xl`, to 40px in a scratch copy, and record the failure message for each
- [x] 4.4 Prove 1.8: leave each new size out of the manifest in a scratch copy, and record the message
- [x] 4.5 Chromatic: Sizes is the only existing component story that changed, and Touch sizes and With icons are new. Katy approves the changes *(she accepted the 8 changes on PR #153)*
- [ ] 4.6 Walk through section 1 in Storybook, light and dark (Katy) *(not recorded as done; her auto-approval covered the merge)*
- [x] 4.7 Rename the PR to `feat(button): …`, update its description, and mark it ready once checks are green. Katy approves and merges *(merged 2026-12-22 on her go-ahead)*

## 5. After merge

- [x] 5.1 **Release, when Katy says go:** its own PR rolls Unreleased into the next minor version (0.7.0) and moves the starter's version pin. That also ships the `warning` work from #148. Tag it once merged
- [ ] 5.2 Update `add-component-manifests` (PR #150): this change has landed, and `button.manifest.mjs` has to carry both sizes *(belongs to PR #150's branch, so it's carried there)*
- [x] 5.3 Archive this change

**Not in this list:** the focus and hover contrast change, `Input` and `Select` sizes, the
experiment-hub swap, and the MVDS Core sync. Each needs its own go-ahead.

## Apply notes (2026-12-22)

- **Approval:** Katy, from her other chat: "I want the rest of the button effort to be auto approved - let me know when it deploys".
- **4.2:** gate scripts 163 of 163, and stories 97 of 97 in light and again in dark. Run locally in copies of the repo that use the container's own Chromium, because the pinned one isn't installed there. CI runs the normal setup.
- **4.3:** at 40px, three stories fail for each size. `xl`: `"Extra large" is 48px tall` expected, `"Extra large" is 40px tall` received. `icon-xl`: `"Add, extra large" is 48 × 48px` expected, `40 × 40px` received.
- **4.4:** with either size left out, `check:figma` says `axis "size" drifted … (missing from manifest: xl)`, or `icon-xl`.
- **3.6:** the snapshot's count of declared Figma variants goes from 152 to 176. That counts what the manifests declare. MVDS Core itself still holds 72 Button variants until a sync.
- **4.5:** Chromatic flags 8 stories. Comparing all 95 existing stories against `main` locally found 6 that differ, plus the 2 new ones: Sizes; four `Site/ElementsOfMvds` stories ("152 declared variants" is now 176); and `Site/VerificationPanel` Live (it prints the commit). No other story's picture changed.

## Close-out (2026-12-22)

- **Shipped:** merged in #153, live on the MVDS site, and on npm as 0.7.0 (#156). A fresh install of the published package builds (`npm run verify:consumer`).
- **4.6 is open:** no separate Storybook walkthrough was recorded. Katy auto-approved the rest of this work and accepted the Chromatic changes on #153.
- **5.2 is open:** PR #150 still has to add `xl` and `icon-xl` to `button.manifest.mjs`.
- **Not done here, each needs its own go-ahead:** the focus and hover contrast fixes, `Input` and `Select` sizes, the experiment-hub swap, and the MVDS Core sync.
