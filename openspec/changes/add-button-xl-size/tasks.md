> **No new Figma round.** The build follows the approved page
> [`02.0 Propose: add-button-xl-size update`](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=14-29).

# add-button-xl-size — tasks

## 1. User outcomes (from spec scenarios)

- [ ] 1.1 Builder writes `<Button size="xl">` with a one-line label and gets a 48px tall button with 32px side padding and a 16px medium label (*xl sets height, padding and label together*)
- [ ] 1.2 Builder adds an icon at either end of an `xl` label and sees a 16px icon, an 8px gap and 24px padding on that side (*An icon beside an xl label follows the lg pattern*)
- [ ] 1.3 Builder writes `<Button size="icon-xl">` and gets a 48 by 48px button with a 16px icon (*icon-xl is square*)
- [ ] 1.4 Builder upgrades MVDS and every existing Button looks the same, and a Button with no `size` is still 32px tall (*Existing sizes render the same*)
- [ ] 1.5 Builder sees both sizes in every variant and disabled, and they pass the size and accessibility checks in light and dark (*Both sizes pass in light and dark*)
- [ ] 1.6 User on a narrow screen can read a whole long label, wrapped between words, without scrolling sideways (*A long label stays readable on a narrow screen*)
- [ ] 1.7 Agent reading Button's Figma manifest finds `xl` and `icon-xl`, and `check:figma` passes (*Figma manifest matches the code*)

## 2. Preview (Storybook)

All in `src/components/ui/button.stories.tsx`. Each measured story has a `play` test, written before
the code in §3 and seen to fail without it.

- [x] 2.1 `AllSizes`: all eight sizes. Test every height, so a changed existing size fails too, and that no `size` means 32px
- [x] 2.2 `ExtraLarge`: `xl` and `icon-xl` in all six variants, enabled and disabled. Test height, padding, label size and weight, and that `icon-xl` is square
- [x] 2.3 `ExtraLargeWithIcon`: a leading and a trailing icon. Test the padding, gap and icon size
- [x] 2.4 `LongLabel`: in 320px, a long `xl` label alone, with a leading icon, and beside an `icon-xl` in a row that can't wrap. Test that nothing overflows and the label takes more than one line
- [x] 2.5 `NarrowColumns`: "Continue" and "Destructive" in two columns at 320px. Test that each stays on one line (N1)
- [x] 2.6 `Focused`: an `xl` button with keyboard focus
- [x] 2.7 `Sizes`: correct its "every size" comment and add the missing options to the size control. Leave what it renders alone, so its visual baseline proves 1.4

## 3. Implementation

- [x] 3.1 `src/components/ui/button.tsx`: add `xl` and `icon-xl` with the design's draft classes, and update the size comment: 48px, the minimum height and why only `xl` wraps (N8)
- [x] 3.2 `figma/components/button.figma.mjs`: add both options in the code's order, with `space-48`, `space-32`, `space-8` and `Type/Body`
- [x] 3.3 Rules: add 48 for Button in `AGENTS.md`, `src/components/ui/CLAUDE.md` and `.github/copilot-instructions.md`, and say when to use `xl`: a touch-friendly screen, instead of a height class
- [x] 3.4 `src/components/ui/input.tsx` and `input.stories.tsx`: comments only. Input matches Button's `sm`, `default` and `lg`, not `xl`
- [x] 3.5 `CHANGELOG.md`: an entry under Unreleased naming #154
- [x] 3.6 Regenerate `src/generated/manifest-snapshot.json` if the build changes it

## 4. QA

- [x] 4.1 `npm run build`, `check:contrast`, `check:principles`, `check:deps`, `check:figma` and `check:release`, reading what each one says
- [x] 4.2 `npm test`: the gate scripts, then every story in light and dark. If this container can't run the stories, CI's `build-and-test` does, and the PR says so
- [ ] 4.3 Chromatic shows new stories only, with no change to existing ones
- [x] 4.4 Compare the built stories with Figma page `02.0`, in light and dark
- [ ] 4.5 Katy checks §1 in Storybook and approves the new Chromatic stories
- [ ] 4.6 PR description lists every code change, and #154 is marked ready once checks are green. Katy merges

## Not in these tasks

- **The release.** It's its own step after the merge, and the experiments can't use `xl` until then.
- **Moving the experiments over.** That happens in experiment-hub, after the release.
- **Adding the sizes to MVDS Core.** Only when Katy asks for a sync.

## Apply notes (2026-12-22)

- The five measured stories were run before the code and failed on the missing sizes, then passed with it.
- Stories ran in this container too: 101 passed in light and 101 in dark, using its own Chromium instead of the pinned version. CI runs the pinned one.
- §1 stays unticked until Katy has checked it (4.5). Tests already cover 1.1 to 1.6, and `check:figma` covers 1.7.
