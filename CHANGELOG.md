# Changelog

All notable changes to MVDS are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and MVDS follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). MVDS is pre-1.0
(`0.x`): per the house rules, breaking changes may land in any release until
`1.0.0`.

> Every `feat`/`fix` PR lands its own entry under **Unreleased** in the same PR
> (the `mvds-release-notes` skill drafts one). A PR that changes nothing a
> consumer installs or reads is named in an `<!-- internal: #N — reason -->`
> comment instead. `npm run check:release` enforces both, and fails when recorded
> work has waited 30 days for a release. Entries roll into the next tagged version
> when a release is cut.

## [Unreleased]

Nothing yet.

## [0.8.0] - 2026-12-23

The usage-rules release. Every component now says how it's meant to be used, and
your app can check itself against those rules with one command.

### Migration from 0.7.0

1. **On `0.x`, a caret pins the minor.** `^0.7.0` never resolves to 0.8.0, so
   change the range to `^0.8.0`.
2. **To check your app, run `npx mvds-check <folders> --report`.** It lists what
   breaks a rule without failing. Drop `--report` when you want it to fail your
   build. (#150)
3. **Long `size="xl"` labels now wrap.** Look at any `xl` Button whose label used
   to run past its container. (#154)

### Added

- **Usage rules for every component, and a command that checks your app against them.** Each component now says what it sits inside, what it needs inside it, and which props and values it takes. `npx mvds-check app components` finds uses that break a rule and prints the reason and the fix; add `--report` to see the list without failing. The rules match the version you installed, and are also readable as `@beckharrisdesign/mvds/component-usage.json`. Nothing changes until you run it, and no new packages are installed. (#150)

### Fixed

- **A long `Button size="xl"` label wraps and the button grows**, so it no longer runs off a phone screen. It wraps between words, an icon beside it stays put, and an `xl` Button can now shrink beside its neighbours. A label that fits on one line still gives a 48px button with the same padding and text. The other sizes stay on one line. (#154)

## [0.7.0] - 2026-12-22

The touch and warning release. Button gets a 48px size for anything people tap,
and MVDS can now say "needs attention, you can still continue" in color, Badge,
Callout and Field. Text links are underlined before you hover them.

### Migration from 0.6.0

1. **On `0.x`, a caret pins the minor.** `^0.6.0` never resolves to 0.7.0, so
   change the range to `^0.7.0`.
2. **Every `Button variant="link"` is now underlined at rest.** Check any place
   that relied on it looking like plain text; `ghost` still does. (#155)
3. **Buttons made taller by hand can use a size.** Swap `min-h-11` / `min-h-12`
   for `size="xl"`, or `size="icon-xl"` for icon-only. A 44px button grows by
   4px. Nothing changes if you leave them. (#153)
4. **The destructive Badge is slightly fainter in dark mode**, so expect small
   pixel differences there. (#148)

### Added

- **`warning` status token**: needs attention, you can still continue. `--warning` / `--warning-foreground` in light and dark, plus `Badge variant="warning"`, `Callout tone="warning"` (tint, 4px inline-start edge, screen-reader "Warning:"), and `Field warning` (non-blocking: no `aria-invalid`, error > warning > help). Mirrored into MVDS Core. (#148)
- **`check:contrast` measures status text on its own tint.** Success, warning and destructive are each checked on their `/10` (light) and `/15` (dark) tint over `background` and `card`. Before this, success sat at 4.50:1 on its tint with nothing measuring it. (#148)
- **`Button size="xl"` and `size="icon-xl"`**: 48px tall, for buttons people tap on a phone or tablet. `xl` keeps `lg`'s 24px side padding and text size, and `icon-xl` is 48 × 48px. The six existing sizes and the default don't change. If you raise a Button's height with `min-h-11` or `min-h-12`, you can switch to these; a 44px button grows by 4px. (#153)

### Changed

- **`Button variant="link"` is underlined at rest**, and the underline thickens on hover. It used to appear on hover only, so in the default theme a link looked the same as `ghost`. Every `link` Button will look different after you upgrade. Mirrored into MVDS Core, and `check:figma` now compares underlines across code, manifest and the last Figma sync. (#155)
- **Destructive Badge dark tint is `/15`, down from `/20`.** At `/20`, destructive text measured 4.13:1 on the terracotta dark card, which fails AA. (#148)
- **OpenSpec `mvds-default`: a rough Figma round now comes with the proposal, before the eval (trial).** Under the hub's order, the proposal carries `0.0 As is` + a rough `01.0 Propose:`. The discovery eval stays blind to it, and design's eval-conditioned rounds start at `02.0`. This only applies to changes created from now on. (#147)

<!-- internal: #152 — landing-page Principles card count, now derived and gated.
     Repo tooling only: nothing a consumer installs or reads changed. -->

## [0.6.0] - 2026-12-15

The Table release. MVDS ships its first data-shaped component, built against
two new principles that came from a hardcoded column width breaking a parallel
build: let content size itself, and design for n, not for the mock. Behind that,
the gates learned to prove they can fail. A declaration has to resolve to
something, an emitted field has to have a reader, and every new check ships with
the case it was written to catch. This release also adds a gate on the release
itself, because 0.5.0 sat on npm for two months while eighteen PRs merged past
it and `Unreleased` still said "Nothing yet."

### Migration from 0.5.0

1. **Light `--muted-foreground` is slightly darker** — `#737373` → `#707070`
   (oklch 0.556 → 0.545). `text-muted-foreground` on `bg-muted` measured
   **4.34:1**, under WCAG AA, and now measures 4.54:1. If you snapshot pixels,
   expect muted text to move by that much in light mode. Dark mode and the
   terracotta preset are unchanged.
   ([#142](https://github.com/beckharrisdesign/mvds/pull/142))
2. **`Card` now sets `--table-surface` to `--card`.** That's how a `Table`'s
   sticky header inside a Card paints the card's surface and not the page's.
   It's a no-op unless you render a `Table`.
   ([#131](https://github.com/beckharrisdesign/mvds/pull/131))

### Added

- **`Table`** — `Table`, `TableCaption`, `TableHeader`, `TableBody`,
  `TableRow`, `TableHead`, `TableCell`, `TableEmpty` and `TableScrollRegion`.
  Every column is sized by what it means, never by pixels: a `60ch` measure for
  long text, `32ch` for ids that wrap at their hyphens. It has a sticky header
  on a new `--table-surface` token, `rules` (horizontal / vertical / both /
  none) and `striped` on the gradation scale. `TableEmpty` keeps the headers and
  takes your copy, because MVDS ships none. `TableScrollRegion` scrolls inside
  itself, so the page never scrolls sideways, and it won't compile without an
  accessible name. Stories cover empty, one, many, long, wide and 480px, in
  light and dark. Mirrored into MVDS Core.
  ([#131](https://github.com/beckharrisdesign/mvds/pull/131),
  [#138](https://github.com/beckharrisdesign/mvds/pull/138),
  [#141](https://github.com/beckharrisdesign/mvds/pull/141))
- **Four principles** — 20 → 24 in the manifest.
  `no-fixed-content-dimensions` (*let content size itself*, enforced). No
  absolute px dimension on an axis content flows along: say a max, a ratio, a
  token or an intrinsic instead. `scale-to-the-data` (*design for n, not for the
  mock*, guiding). Every collection holds up at 0, at 1, at many, long and wide.
  `declarations-must-resolve` and `outputs-need-readers` turn the gate lessons
  below into manifest records.
  ([#129](https://github.com/beckharrisdesign/mvds/pull/129))
- **`check:release`** — the gate this release is the first to pass. It checks
  that every feat/fix PR since the last tag is named here, and that package.json's
  version has a section. It also fails when recorded work has waited more than
  30 days without a release, when a merged version bump goes a week without
  its tag, and when `examples/starter`'s pin no longer resolves to the current
  version. On a PR it claims that PR's own commits, so
  a feature names itself in `Unreleased` as it lands instead of being
  reconstructed later. ([#146](https://github.com/beckharrisdesign/mvds/pull/146))

### Changed

- **The gates prove they can fail.** A finite mapping in `figma/conventions.mjs`
  is now a `{ source, target, members }` record that `check:figma` expands, and
  M0 fails on a record it doesn't recognise instead of skipping it. Every key
  the snapshot generator writes must have a reader under `src/` or a stated
  reason. Every new check in `scripts/lib/` is a pure function with a test that
  feeds it the bug it exists for.
  ([#128](https://github.com/beckharrisdesign/mvds/pull/128))
- **The Figma sync stamps are gated.** `tokenSync` and `componentSync` in
  `figma.lock.json` used to be checked by nothing. They now hold a fixed result
  vocabulary, zero recorded mismatches, a real past date and a real commit
  (S1–S6). The dead `commitsBehind` field is gone.
  ([#127](https://github.com/beckharrisdesign/mvds/pull/127))
- **The package's homepage is mvds.beckharrisdesign.com.**
  ([#144](https://github.com/beckharrisdesign/mvds/pull/144))

### Fixed

- **The OpenSpec layer is current with experiment-hub again, and its drift
  check can fail.** The hub moved its skills to `skills/<name>/SKILL.md` in
  September. The weekly check read the resulting 404 as "hub unreachable" and
  passed for twelve weeks while the copy fell behind. Skills now use the hub's
  layout, `experiment-hub-lite` carries the hub's proposal-time Figma round,
  and a missing file counts as drift. A hub the scheduled run can't read turns
  the run red. ([#145](https://github.com/beckharrisdesign/mvds/pull/145))
- **`text-muted-foreground` on `bg-muted` clears AA in light mode**, and
  `check:contrast` now measures that pair, so it can't regress. Found by a
  consuming experiment's axe run. See Migration.
  ([#142](https://github.com/beckharrisdesign/mvds/pull/142))
- **The Figma z-layer mapping points at the tokens that exist.** It still named
  `--z-*` after the rename to `--z-index-*`, and nothing executed it.
  ([#124](https://github.com/beckharrisdesign/mvds/pull/124))
- **The base `--radius` is tracked in the Figma lock** (`Sizing/radius`,
  `VariableID:2:21`), and a binding is checked by what it resolves to, not only
  by its name. ([#130](https://github.com/beckharrisdesign/mvds/pull/130))
- **`check:principles` reports the files it checked, not the files it walked.**
  It had claimed 87 against 75 actually examined.
  ([#121](https://github.com/beckharrisdesign/mvds/pull/121))
- **`repository.url` is in npm's canonical form**, so publish stops
  auto-correcting it. ([#123](https://github.com/beckharrisdesign/mvds/pull/123))

<!-- internal: #134 #136 — CI runner pin and Playwright install; #135 — post-merge
     hook; #137 — landing-page Figma card count; #140 — 1Password secret sync.
     Repo tooling only: nothing a consumer installs or reads changed. -->

## [0.5.0] - 2026-10-13

The packaging release. Installing MVDS went from 386 transitive packages to 55,
and the z-layer utilities started working for the first time. Behind that, the
OpenSpec loop grew a discovery eval stage and the capability registry went from
one promoted spec to fifteen — the repo now records what it knows about itself.
The Figma mirror stopped being able to drift quietly: its coverage gate now
answers "is everything that should be mirrored declared?" rather than only "are
the declared manifests correct?".

### Migration from 0.4.0

1. **The `z-*` utilities were inert and now emit.** `z-overlay`, `z-float`,
   `z-modal`, `z-toast` and `z-chrome` were authored against a `--z-*`
   custom-property prefix Tailwind v4 does not read, so no rule was ever
   generated and every one of them computed `z-index: auto`. They now resolve
   to 100 / 200 / 300 / 400 (chrome 10). **If you worked around the dead
   utilities with your own z-index, re-check your stacking** — the class names
   are unchanged, so the fix is silent at the call site.
   ([#93](https://github.com/beckharrisdesign/mvds/pull/93))
2. **Button's default hover is no longer pixel-identical.** The last
   brand-family alpha in vendored `ui/` is replaced by a `color-mix` on
   `--primary`. Alpha composites in sRGB, `color-mix` interpolates in oklch, so
   light-mode hover moves `#454545` → `#3e3e3e`. Intentional: oklch is the
   system's colour space.
   ([#95](https://github.com/beckharrisdesign/mvds/pull/95))

### Changed

- **The published dependency graph is 86% smaller** — 386 transitive packages
  → **55**. `shadcn` sat in runtime `dependencies` to satisfy one `@import`
  supplying ~1.6 KB of static CSS, costing 302 packages — 78% of what every
  consumer installed. That CSS is vendored at `src/shadcn-variants.css` and
  `shadcn` is a devDependency, so `npx shadcn add` is unaffected; the seven
  `ui/` files that imported the `radix-ui` umbrella now import the six
  primitives they actually use. A new `check:deps` gate holds the line with a
  ceiling of 55 and no headroom, rejects any `bin`-declaring runtime dependency
  imported nowhere under `src/`, and byte-compares the vendored CSS against
  upstream. ([#108](https://github.com/beckharrisdesign/mvds/pull/108))
- **The stepping rule now names its exception.** Gradation steps govern
  *authored surfaces*; interaction states derive from the variant's own rest
  token. A step is an absolute position and a hover is a relative offset, so
  forcing hovers onto steps is a brand-specific guess — proved by the contrast
  gate, which caught terracotta/dark at 2.78:1 when the stepped version was
  tried. Enforced as a narrowed pattern rather than per-line suppressions.
  ([#95](https://github.com/beckharrisdesign/mvds/pull/95),
  [#96](https://github.com/beckharrisdesign/mvds/pull/96))
- **The capability registry went from 1 promoted spec to 15.** Every change
  shipped through v0.4.0 had left its delta specs stranded in change folders;
  those promoted, and the loop has stayed drained since. `openspec/changes/`
  now holds only `archive/`.
  ([#92](https://github.com/beckharrisdesign/mvds/pull/92),
  [#104](https://github.com/beckharrisdesign/mvds/pull/104),
  [#107](https://github.com/beckharrisdesign/mvds/pull/107),
  [#109](https://github.com/beckharrisdesign/mvds/pull/109),
  [#111](https://github.com/beckharrisdesign/mvds/pull/111))
- **The site speaks the canonical framing** — the hero carries the founder's
  copy verbatim with the proof line as a checklist, and the manifest dashboard
  was rebuilt as "Elements of the MVDS": six peer cards in a declared order,
  each stating what it is, what is checked, and by which gate.
  ([#105](https://github.com/beckharrisdesign/mvds/pull/105),
  [#106](https://github.com/beckharrisdesign/mvds/pull/106))
- **`check:figma` fails closed on coverage.** It enumerated the declared
  manifests and validated what it found, so it answered *"are the declared
  manifests correct?"* and never *"is everything that should be mirrored
  declared?"* — enrollment was opt-in. `Input` and `Dropzone` reached both code
  and Figma while the gate reported `17 component manifest(s) match` against a
  lock recording 19. Coverage is now derived from the component filesystem via a
  `mirrorScope` glob: every file is mirrored, or carried by a `notMirrored`
  record with a reason and a prop-signature fingerprint, and never both — three
  states, no fourth. A staleness guard recomputes each exclusion's fingerprint,
  and lock reconciliation walks `figma.lock.json` entry-wise so single
  components with a null `componentSetId` are covered too. Reports
  `19 mirrored · 6 excluded · 25 classified`.
  ([#115](https://github.com/beckharrisdesign/mvds/pull/115))

### Added

- **A discovery eval stage in the OpenSpec loop.** A change now captures and
  judges the current surface (`0.0 As-is` → `0.5 Eval` → `0.6 Eval Summary`,
  founder stop) *before* a proposal exists, and every proposal is judged
  comparatively via a `1.5 Eval Delta` ledger. The rubric is manifest data —
  principle records carrying an `evalLens`, all ten Nielsen heuristics — not a
  hardcoded checklist. The first full live run caught a mailto dead end and
  four typographic runts.
  ([#98](https://github.com/beckharrisdesign/mvds/pull/98),
  [#101](https://github.com/beckharrisdesign/mvds/pull/101))
- **`/opsx-propose`, `/opsx-explore`, `/opsx-apply`, `/opsx-archive` as real
  Claude Code commands**, with a per-phase model policy: apply is pinned to
  sonnet (mechanical execution against an approved `tasks.md`), the judgment
  phases inherit the founder's choice, and the two side-effectful phases are
  founder-triggered only.
  ([#99](https://github.com/beckharrisdesign/mvds/pull/99),
  [#100](https://github.com/beckharrisdesign/mvds/pull/100))

### Fixed

- **The z-layer tokens land on the Tailwind v4 namespace** — see Migration.
  Measured before: all four Layer levels computed `z-index: auto`. After:
  100 / 200 / 300 / 400.
  ([#93](https://github.com/beckharrisdesign/mvds/pull/93))
- **The post-merge hook now recognises squash merges.** It only detected true
  merge commits, so every squash-merged PR branch was skipped and stale
  branches accumulated until hand-cleaned; it now proves a branch's work is on
  main by `git cherry` patch-equivalence.
  ([#94](https://github.com/beckharrisdesign/mvds/pull/94))
- **Promoted specs carry the `## Purpose` section the validator requires.**
  Every spec failed `openspec validate --specs`, which made `openspec archive`
  abort and forced `--no-validate` — skipping validation of the delta being
  promoted. ([#97](https://github.com/beckharrisdesign/mvds/pull/97))
- **Count-and-label pairs no longer split across lines** in the site's element
  tallies at narrow widths.
  ([#110](https://github.com/beckharrisdesign/mvds/pull/110))
- **The Figma lock's sync stamp tells the truth.** `syncedAt`/`syncedFromCommit`
  read `2026-07-29` / `8f791b1` although the `Input` and `Dropzone` component
  sets had been pushed on 2026-08-23 — that run updated Figma but neither the
  stamp nor the `components` map, so the landing page reported the mirror ~14
  commits further behind than it was. Restamped to `4bbd49a`, the commit whose
  `Input`/`Dropzone` those sets mirror, with both now recorded in the lock. The
  stamp's ownership is written down: the component-sync skill sets it, the
  token-sync skill deliberately never touches it.
  ([#113](https://github.com/beckharrisdesign/mvds/pull/113))

## [0.4.0] - 2026-08-23

The theming release, plus the first-screen controls. Color modulation became
five authored, checked gradation steps per brand family; brands became scoped
presets you wrap around any subtree; typography faces and sizes became runtime
tokens overridable in plain CSS; and the two controls almost every experiment
ships first — a single-line `Input` and a file `Dropzone` — joined the package,
closing the gaps both August dogfoods hit on their first screen.

### Migration from 0.3.0

Breaking (pre-1.0 clean breaks):

1. **The `primary-50…950` / `secondary-50…950` utilities are gone.** Color
   modulation now steps on the authored gradation scale — `primary-1…5` /
   `secondary-1…5` per brand family, per mode (1 = faintest tint against the
   mode's background, 5 = strongest; roles are contract: 1–2 tint surfaces,
   3 decorative, 4–5 text-safe). Migrate by role, e.g. `from-primary-100` →
   `from-primary-1`, `text-primary-700` → `text-primary-4` or `-5`.
2. **Ad-hoc brand alpha (`bg-primary/10`, `color-mix` on brand families) is
   out of contract** — step on the gradations instead. Machine-enforced in
   this repo as `step-on-color-gradations`; generic type sizes
   (`text-2xl`) are likewise enforced as `step-on-type-ramp`.
3. **Font overrides move to plain CSS.** Faces and step sizes are runtime
   tokens: set `--font-sans` / `--font-heading` / `--text-*-size` in `:root`
   (or a `[data-brand]` scope) — no `@theme` block, and there are no
   `font-sans`/`font-heading` utilities (`font-mono` remains one).

New exports (additive):

```ts
import { Input, inputVariants, Dropzone } from "@beckharrisdesign/mvds"
```

```css
@import "@beckharrisdesign/mvds/themes/terracotta.css"; /* scoped brand preset */
```

### Added

- **Stepped color gradations** — `primary-1…5` / `secondary-1…5`, authored per
  mode with role contracts, validated by the token-level AA gate; stepping
  between authored values replaces derived ramps and ad-hoc alpha as the way
  UI modulates brand color.
  ([#82](https://github.com/beckharrisdesign/mvds/pull/82))
- **Scoped brands** — wrap any subtree in `data-brand="<name>"` and it wears
  that brand's preset (semantic roles + its authored gradation steps) in both
  modes; the terracotta preset ships as `themes/terracotta.css` and doubles as
  the template for writing your own. The contrast gate iterates brands ×
  modes. ([#83](https://github.com/beckharrisdesign/mvds/pull/83))
- **Themeable typography** — runtime face tokens (`--font-sans`,
  `--font-heading`) and per-step size tokens (`--text-display-size` …
  `--text-caption-size`): serif headings or a bigger display step is one
  plain-CSS declaration, app-wide or inside a brand scope.
  ([#84](https://github.com/beckharrisdesign/mvds/pull/84))
- **`Input`** — the single-line text control, 8-grid tuned with a `size` prop
  that mirrors Button's (sm/default/lg → 24/32/40), so an input beside a
  button aligns by construction; composes with `Field` for label/help/error
  wiring. ([#85](https://github.com/beckharrisdesign/mvds/pull/85))
- **`Dropzone`** — accessible file selection: drag / drop / paste / picker
  over a hidden file input, a real button in the a11y tree, polite `aria-live`
  announcements, and a removable selected-file list. It ends at "files
  selected" — transport and previews stay app concerns.
  ([#85](https://github.com/beckharrisdesign/mvds/pull/85))
- **Storybook Intro IA** — Start Here / Get Started / How We Enforce /
  Principles boards, plus the *How we enforce* verification docs.
  ([#74](https://github.com/beckharrisdesign/mvds/pull/74),
  [#75](https://github.com/beckharrisdesign/mvds/pull/75))

### Changed

- README component inventory now reflects the real surface (ten controls, the
  `Field`/`Dropzone` form patterns, the blocks) instead of the stale
  two-component list.
  ([#85](https://github.com/beckharrisdesign/mvds/pull/85))
- Figma: MVDS Core's variable collections synced to this release's token layer
  (gradations, `Typography/font-heading`, per-step size variables bound to the
  `Type/*` styles), and HF design explorations now bind the published library
  instead of hand-mirroring values.
  ([#86](https://github.com/beckharrisdesign/mvds/pull/86),
  [#87](https://github.com/beckharrisdesign/mvds/pull/87))

### Removed

- The derived `primary/secondary 50…950` ramps and their relative-color
  formulas (see Migration). Five authored steps with checked role contracts
  replace eleven derived ones nothing consumed.
  ([#82](https://github.com/beckharrisdesign/mvds/pull/82))

## [0.3.0] - 2026-07-29

Spatial layout became a first-class vocabulary (`Chrome`, `Section`, `Layer`),
the package moved to public npm so a stranger can install with zero auth, and
the landing page became a shareable proof of the system — validated install
path, honest gate statuses, principles with provenance, and a public Figma
mirror.

### Migration from 0.2.0

**Install path (breaking for anyone still on GitHub Packages):**

1. **Delete any `@beckharrisdesign:registry=https://npm.pkg.github.com` line**
   from `.npmrc` (local, CI, Vercel). Auth tokens for GitHub Packages are no
   longer needed or used.
2. **Install from the public registry** — `npm install @beckharrisdesign/mvds`
   with no `.npmrc` and no `NODE_AUTH_TOKEN`.
3. **Bump the pin** — `"@beckharrisdesign/mvds": "^0.3.0"`.

**New exports** (additive; no action required unless you want to use them):

```ts
import {
  Chrome,   // type ChromePosition
  Section,  // bg / py / innerSize
  Layer,    // type LayerLevel
} from "@beckharrisdesign/mvds"
```

Prefer starting from [`examples/starter/`](examples/starter) — CI builds that
exact app against the published package on every PR (`npm run verify:consumer`).

### Added

- **Spatial layout primitives** (`Chrome`, `Section`, `Layer`) — the vocabulary
  for how much of the viewport is persistent chrome vs. page content vs. what
  floats above the layout entirely:
  - **`Chrome`** — sticky structural region at `position` `top` | `bottom` |
    `left` | `right`; dimensions from `--chrome-*` tokens; `bg` from the
    semantic surface set.
  - **`Section`** — full-width content band with `bg`, `py` (`24` | `64`), and
    an inner `Container` via `innerSize`.
  - **`Layer`** — fixed full-viewport surface at `level` `overlay` | `float` |
    `modal` | `toast`, backed by `--z-*` tokens (`z-chrome` … `z-toast`).
  Covered in `layout.stories.tsx`. Mirrored into MVDS Core as Figma component
  sets (with Foundations & Starters templates composed from live instances).
  ([#55](https://github.com/beckharrisdesign/mvds/pull/55),
  [#62](https://github.com/beckharrisdesign/mvds/pull/62))

- **Public npm + Trusted Publishing** — `@beckharrisdesign/mvds` publishes to
  `registry.npmjs.org` via OIDC (no long-lived `NPM_TOKEN`). A stranger installs
  with zero config.
  ([#64](https://github.com/beckharrisdesign/mvds/pull/64),
  [#65](https://github.com/beckharrisdesign/mvds/pull/65))

- **Validated consumer path** — `examples/starter/` (copy to start an
  experiment) plus `npm run verify:consumer`, which installs the published
  package with no auth and asserts the token layer and `@source dist-lib` both
  landed. Wired as a CI job that deliberately skips `npm ci` so it reproduces a
  stranger's machine.
  ([#66](https://github.com/beckharrisdesign/mvds/pull/66))

- **Design principles as a first-class surface** — provenance (founder vs
  external) and enforcement (automated vs judgment) on every principle; five
  guiding principles adopted from Nielsen's heuristics with mandatory citation
  URLs. Shown on the landing page; guiding principles are skipped by
  `check:principles` (judgment, not a build failure).
  ([#66](https://github.com/beckharrisdesign/mvds/pull/66))

- **Shareable landing page** — hero, principles, real gate statuses (build-time
  execution of the fast checks), install docs that match public npm, checked-in
  Figma mirror previews, and a public view-only link to MVDS Core that opens
  Foundations & Starters (not Sync Reports). Live share reachability is gated by
  `npm run verify:figma-share`.
  ([#53](https://github.com/beckharrisdesign/mvds/pull/53),
  [#60](https://github.com/beckharrisdesign/mvds/pull/60),
  [#66](https://github.com/beckharrisdesign/mvds/pull/66),
  [#67](https://github.com/beckharrisdesign/mvds/pull/67),
  [#68](https://github.com/beckharrisdesign/mvds/pull/68))

- Figma variable panel grouped into `Color/` · `Typography/` · `Spacing/` ·
  `Sizing/` (recorded in the lock so future syncs target the real names).
  ([#61](https://github.com/beckharrisdesign/mvds/pull/61))

- 8-grid `gap` values documented on Stack / Inline / Grid JSDoc (editor
  tooltips + Storybook autodocs at the point of use).
  ([#56](https://github.com/beckharrisdesign/mvds/pull/56))

### Changed

- Landing shell dogfoods `Chrome` + `Section` instead of a hand-rolled header /
  `Container` scaffold.
  ([#60](https://github.com/beckharrisdesign/mvds/pull/60))
- Branch & PR workflow mirrored from experiment-hub (adapted to MVDS naming);
  post-merge cleanup hook so merged branches/worktrees do not accumulate.
  ([#57](https://github.com/beckharrisdesign/mvds/pull/57),
  [#58](https://github.com/beckharrisdesign/mvds/pull/58),
  [#63](https://github.com/beckharrisdesign/mvds/pull/63))

### Fixed

- `verify:consumer` auto-falls back to packing the working tree when the
  starter's version pin is not on the public registry yet — so a release PR that
  bumps to `^0.3.0` before the tag publish no longer fails the consumer-path
  gate with `ETARGET`. After publish, the same command gates the live install
  again.
  ([#69](https://github.com/beckharrisdesign/mvds/pull/69))
- Token-layer parity check no longer false-flags intentional `:root`-only ramps
  (`gray-*` / `primary-*` / `secondary-*`) or chrome dimension tokens as mode
  drift.
  ([#66](https://github.com/beckharrisdesign/mvds/pull/66))
- Chromatic Capture Cloud hangs fail fast (step timeout) instead of burning the
  full job budget.
  ([#59](https://github.com/beckharrisdesign/mvds/pull/59))

## [0.2.0] - 2026-06-18

The code→Figma component mirror became real, typography joined color and spacing
as a fully gated foundation, and the first real consumer (`bhd-headless-notion`)
prompted four new content block primitives: `MediaFrame`, `Blockquote`,
`Callout`, and `Hero`.

### Migration from 0.1.0

**Breaking changes in this release (pre-1.0; no compat shims):**

1. **`Badge` `secondary` variant removed** — replace with `variant="muted"`.
2. **`chart-1`…`chart-5` tokens removed** — if you referenced them directly,
   map to the gray scale: `chart-1` → `gray-300`, `chart-2` → `gray-500`,
   `chart-3` → `gray-600`, `chart-4` → `gray-700`, `chart-5` → `gray-800`.
3. **System typeface is now Inter** — if you relied on Geist Variable being the
   default sans font, update your Figma text styles and any font imports in your
   consuming app. `@fontsource-variable/inter` ships in the package.

**New exports** (additive; no action required unless you want to use them):

```ts
import {
  MediaFrame,   // type MediaRatio
  Blockquote,
  Callout,
  Hero,
} from "@beckharrisdesign/mvds"
```

### Added

- **Four content block primitives** (`MediaFrame`, `Blockquote`, `Callout`,
  `Hero`) in a new `src/components/blocks/` family, covered by a shared
  `blocks.stories.tsx` and a new `story-coverage-blocks` principle. Requested
  by `bhd-headless-notion` as the layout atoms needed to render real CMS pages:
  - **`MediaFrame`** — div wrapper that enforces an aspect ratio with
    `overflow-hidden` clipping. `ratio` prop: `"video"` (16:9, default),
    `"square"`, `"portrait"` (3:4), `"wide"` (2.35:1). Drop any embed,
    `img`, `video`, or iframe inside; the frame contains and clips it.
  - **`Blockquote`** — semantic `<blockquote>` with a 4px `border-primary` left
    accent, 24px left padding, and `text-body-lg italic` typography. Pure
    typographic; no interactivity. Use a `<p className="not-italic">`
    child for attribution — not `<footer>`, which carries the `contentinfo`
    ARIA landmark role and fails the duplicate-landmark gate when more than
    one blockquote appears on a page.
  - **`Callout`** — muted-background box with an optional `icon` prop slot
    (any `ReactNode` — Lucide icon, emoji string, etc.) and a `children` content
    area that accepts arbitrary block content, not just a single string. Uses
    `<Inline>` internally to align icon and content.
  - **`Hero`** — full-bleed `<section>` with an optional `backgroundImage` prop
    (a URL string) that renders a `bg-gradient-to-t from-background/80` scrim
    and constrains children to `<Container size={containerSize}>`.
    `containerSize` defaults to `"xl"`; vertical padding defaults to `py-24`
    (96px) and is overridable via `className`.
  ([#50](https://github.com/beckharrisdesign/mvds/pull/50))

- Consumer packaging + docs, hardened by the first real ingestion
  (`bhd-headless-notion`): a `tokens.css` export (the token layer with external
  `@import`s stripped, for apps that bring their own Tailwind/reset/font),
  a `prepack` hook + CI step so `dist-lib` can no longer ship stale (the first
  ingestion ran on a build still carrying Geist after the Inter switch), and
  `docs/CONSUMING.md` + `docs/THEMING.md` — the agent-followable ingestion
  runbook and the token-cascade theming recipes, with pointers from README and
  AGENTS.md. A cold-start ingestion test (fresh Next 16 app, docs only) also
  caught `lucide-react` living in devDependencies while being externalized in
  shipped components — moved to `dependencies`.

- Three 11-step color scales (`50…950`): `gray-*` as a fixed black↔white ladder
  on the system's existing lightness rungs, and `primary-*` / `secondary-*`
  **derived from their base token via CSS relative color** — re-branding
  `--primary` recolors its entire ramp automatically, in code and (after a
  token re-sync) in the Figma mirror. Rendered in `Foundations/Color` with a
  play guard that pins the derivation, and sanctioned as token utilities in the
  no-hardcoded-color principle (`gray-*` is ours now; `slate`/`zinc`/… stay
  forbidden).
  ([#36](https://github.com/beckharrisdesign/mvds/pull/36))

- Component manifests (`figma/components/*.figma.mjs`) + the `npm run check:figma`
  drift guard — the authored, PR-reviewed spec for the code→Figma component
  mirror, gated so a variant changed in code can't silently leave the mirror
  stale.
  ([#24](https://github.com/beckharrisdesign/mvds/pull/24))
- `mvds-figma-component-sync` skill + the publish-as-merge-gate review model:
  the sync updates component sets in place and never publishes — the founder's
  **Publish library** click is the merge approval.
  ([#25](https://github.com/beckharrisdesign/mvds/pull/25))
- First real component sync recorded: `figma/figma.lock.json` (node identity so
  re-syncs update in place and instances survive) and the derived
  `{token}-tint` variable convention — alpha lives in the variable value per
  mode, because Figma drops paint-level opacity when instances re-resolve modes.
  ([#27](https://github.com/beckharrisdesign/mvds/pull/27))
- Typography drift gate: the font family is declared in `figma/conventions.mjs`
  (`typography` record — code vs Figma family names + the weight → Figma-style
  map) and enforced by `check:figma` in both directions: code ↔ manifest
  (`--font-sans`, the `@fontsource` dependency, every ramp/manifest weight
  mappable) and manifest ↔ `figma.lock.json`'s recorded text-style fonts, so
  font drift fails the build even though CI can't reach Figma.
  ([#28](https://github.com/beckharrisdesign/mvds/pull/28))

### Changed

- **Breaking:** removed the unused `chart-1`…`chart-5` tokens and their
  `bg-chart-*` utilities (pre-1.0 clean break; no compat shims). Each old value
  sits on the new gray ladder at the same rung — `chart-1` → `gray-300`,
  `chart-2` → `gray-500`, `chart-3` → `gray-600`, `chart-4` → `gray-700`,
  `chart-5` → `gray-800` (identical resolved colors).
  ([#36](https://github.com/beckharrisdesign/mvds/pull/36))
- **Breaking:** removed `Badge`'s deprecated `secondary` variant alias — use
  `muted` (pre-1.0 clean break; no compat shims).
  ([#26](https://github.com/beckharrisdesign/mvds/pull/26))
- The system typeface is **Inter** (`@fontsource-variable/inter`), switched from
  Geist Variable — the Figma text styles were already Inter, so the family gap
  closed on the code side and the new gate keeps it closed.
  ([#28](https://github.com/beckharrisdesign/mvds/pull/28))

### Fixed

- `docs/SYNC.md` no longer describes the retired paint-opacity tint recipe — the
  text now matches the derived-tint convention that
  [#27](https://github.com/beckharrisdesign/mvds/pull/27) established.
  ([#29](https://github.com/beckharrisdesign/mvds/pull/29))

## [0.1.0] - 2026-06-09

First tagged release. Establishes the token layer, layout primitives, the
manifest-driven principle engine, the installable package, and the Storybook
verification gates.

### Added

- `docs/VERSIONING.md` — the coupling contract: principles and components share
  **one SemVer** (lockstep), and `manifest.version` is recast as the manifest's
  schema/shape version, decoupled from principle content.
  ([#22](https://github.com/beckharrisdesign/mvds/pull/22))
- MVDS is now an installable package (built with `tsup`), and shipped the `Badge`
  component.
  ([#18](https://github.com/beckharrisdesign/mvds/pull/18))
- Manifest-driven principle-enforcement engine — golden rules encoded as data in
  `principles.config.mjs`, enforced by `npm run check:principles` and a
  `principle-edit-guard` PostToolUse hook, with a stubbed context cascade
  (`resolveManifest`) as the seam for per-context principles.
  ([#17](https://github.com/beckharrisdesign/mvds/pull/17))
- `mvds-release-notes` skill — drafts a release-notes entry for the most recently
  merged PR and posts it as a PR comment.
  ([#11](https://github.com/beckharrisdesign/mvds/pull/11),
  [#12](https://github.com/beckharrisdesign/mvds/pull/12))
- Token-level WCAG AA contrast gate (`npm run check:contrast`) over every
  foreground/background token pairing, in both light and dark.
  ([#10](https://github.com/beckharrisdesign/mvds/pull/10))
- `Foundations/Color` Storybook story — the canonical palette specimen.
  ([#7](https://github.com/beckharrisdesign/mvds/pull/7))
- Non-blocking Chromatic visual-regression check on every PR.
  ([#3](https://github.com/beckharrisdesign/mvds/pull/3))
- Deploy hub — a per-PR landing page linking the sample app (`/app/`) and the
  Storybook gallery (`/storybook/`).
  ([#2](https://github.com/beckharrisdesign/mvds/pull/2))
- This changelog.
  ([#15](https://github.com/beckharrisdesign/mvds/pull/15))

### Changed

- Hardened the branch/PR workflow as a house rule (no commits to `main`, enforced
  by a hook) and pinned the stack versions in the README.
  ([#16](https://github.com/beckharrisdesign/mvds/pull/16))
- House rules: every component/primitive must be *covered* by a co-located story,
  while a cohesive primitive family may share one file (the layout primitives live
  in `layout.stories.tsx`).
  ([#13](https://github.com/beckharrisdesign/mvds/pull/13))

### Fixed

- `Badge` now differentiates from `Button` via tone + the semantic status triad,
  with `secondary` kept as a deprecated alias of `muted` for compatibility, and
  uses `text-foreground` on `bg-muted` to clear WCAG AA.
  ([#19](https://github.com/beckharrisdesign/mvds/pull/19))
- Darkened the light-mode `--success` token to clear WCAG AA as text on
  `background`.
  ([#9](https://github.com/beckharrisdesign/mvds/pull/9))

[Unreleased]: https://github.com/beckharrisdesign/mvds/compare/v0.8.0...main
[0.8.0]: https://github.com/beckharrisdesign/mvds/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/beckharrisdesign/mvds/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/beckharrisdesign/mvds/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/beckharrisdesign/mvds/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/beckharrisdesign/mvds/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/beckharrisdesign/mvds/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/beckharrisdesign/mvds/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/beckharrisdesign/mvds/tree/v0.1.0
