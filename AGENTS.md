# AGENTS.md — house rules for MVDS

> Canonical instructions for any AI agent (and human) working in this repo.
> `CLAUDE.md` imports this file. Read it before generating UI.

## What this is

**MVDS — Minimum Viable Design System.** An **agent-first** design system for early
startup prototyping with solid foundational design strategy. **Code is the single
source of truth.** The Figma file is a **generated, one-way mirror** (code → Figma)
— never the other way. Stack: Vite + React + TS, **Tailwind v4** (CSS-first
`@theme`), **shadcn/ui**, Storybook.

MVDS exists so that *intent is encoded* — its reason for being is that you (an
agent) and humans both generate consistent, on-brand UI from it. So anything you
generate must follow the system, not generic shadcn/Tailwind habits.

> **Working in a consumer app instead of this repo?** The ingestion runbook is
> [`docs/CONSUMING.md`](docs/CONSUMING.md) and the brand/theming recipes are
> [`docs/THEMING.md`](docs/THEMING.md). The golden rules below still apply to
> any UI you generate with MVDS components.

## Golden rules (always / never)

- ✅ **Spacing = multiples & fractions of 8.** Use the layout primitives with px
  props (`<Stack gap={16}>`). ❌ Never raw `flex`/`grid` utilities for layout, and
  ❌ never off-grid spacing (`gap-3`=12px, `gap-5`=20px are forbidden).
- ✅ **Gap is the ONLY way to space siblings.** Space between elements comes from
  the parent's `gap` (Stack/Inline/Grid) — full stop. ❌ Never use margins to
  create spacing, and ❌ never give a component an outer margin (it owns no
  external space — its parent positions it). Padding is for a component's own
  inner inset (Card, Container), never to separate siblings. So spacing is always
  one number in one place — easy to read, easy to debug. (Only sanctioned margin:
  `mx-auto` to center a Container.)
- ✅ **Let content size itself.** No absolute pixel dimension on an axis content
  flows along — a table column, a cell, a row height. Say what you actually mean:
  a **max** (`max-w-[60ch]` for a measure), a **ratio** (`<Grid cols>` /
  `<GridItem span>`), a **token** (`w-[var(--chrome-left-width)]`), or an
  **intrinsic** keyword (`w-full`, `w-fit`, `min-w-0` + `truncate`). ❌ Never
  `w-[180px]` on a column — a pixel width is a guess about content you haven't
  seen, and it's the guess that breaks first. ❌ And never `style={{ width: 180 }}`:
  React reads a bare number as px, so it *looks* unitless and isn't. (Control
  metrics on the 8-grid (`h-8`), icon glyph sizes (`size-4`) and border-radius are
  dimensions, not content sizing — they stay. A 1–2px rule is a stroke.) Enforced
  as `no-fixed-content-dimensions`.
- ✅ **Design for n, not for the mock.** Anything rendering a collection must hold
  up at **0**, at **1**, and at far more rows / columns / fields than the design
  showed — plus one value longer than every sample. Each of those is a decision
  someone has to make, and if the build doesn't make it the data will: **empty**
  (say what's missing and how to add it — never a blank panel), **one** (no layout
  that only reads as deliberate in multiples), **many** (scroll or paginate on
  purpose, header still reachable), **long** (wrap, or truncate with the full value
  still available), **wide** (a column or field added later must not force a layout
  re-decision). Judgment, not a regex — `scale-to-the-data`.
- ✅ **Type via the semantic ramp** — `text-display`, `text-h1`…`text-h4`,
  `text-body-lg`, `text-body`, `text-small`, `text-caption`. ❌ Never ad-hoc
  `text-2xl font-bold`.
- ✅ **Color via tokens** — `bg-background`, `text-foreground`,
  `text-muted-foreground`, `bg-primary`, `border-border`, etc. The scales are
  tokens too: `gray-*` (fixed 11-step ladder) and the **gradation scale**
  `primary-1…5` / `secondary-1…5` — five **authored** steps per brand family,
  per mode (1 = faintest tint against the mode's background, 5 = strongest).
  Roles are contract: 1–2 tint surfaces, 3 decorative, 4–5 text-safe. **Step
  between these by default** — stepping on the scale is what makes UI read as
  done and organized (same discipline as the 8-grid; enforced as
  `step-on-color-gradations`). A brand authors its own five per family.
  ❌ Never a generic Tailwind palette (`text-slate-500`) / hardcoded hex /
  `bg-white` / ad-hoc brand alpha (`bg-primary/10`).
- ✅ **Status / intent via the semantic set** — `success` (good), `neutral`,
  `warning` (needs attention, you can still continue), `destructive` (bad:
  blocked or lost). Use as text (`text-success`), a tint (`bg-success/10`), or
  solid with its foreground (`bg-success text-success-foreground`). Warning and
  destructive sit close in lightness, so status never rides on hue alone: pair
  it with an icon and a word. ❌ Never `text-green-500` / `text-red-500` /
  `bg-amber-50`.
- ♿ **Contrast (WCAG AA):** every token foreground/background pairing must clear
  **4.5:1 in both modes** — including each status color solid with its
  `-foreground`, each status color as text on its own tint, and
  `text-success`/`text-destructive` etc. as text on
  `background`, and `muted-foreground` on `background`, `card` **and** `bg-muted`
  (no exceptions). Enforced by `npm run check:contrast`
  (token-level) **and** the a11y gate on stories.
- ✅ **Add UI components via `npx shadcn@latest add <name>`, then tune their
  internals to the 8-grid.** shadcn ships off-grid metrics (`px-2.5`=10, `h-7`=28,
  `gap-1.5`=6); replace them with on-grid values (heights 24/32/40/48; padding/gap
  from the 8-grid set) — this repo's `ui/` components are MVDS-tuned, not pristine
  shadcn, so **re-apply the tuning after every `add`/update**. (Icon glyph sizes &
  border-radius are dimensions, not spacing — leave them.) Otherwise don't rewrite
  these files freehand.
- ✅ **Use each component the way its manifest says.** The `usage` section of the
  `*.manifest.mjs` beside a component says what it sits inside, what it needs
  inside it, and which props and values it takes, each with a reason and a fix.
  Read it before composing with that component. Enforced as `component-usage`,
  which prints the fix. It fails a use it can't follow (`unproven`,
  `unresolved`) as well as a wrong one (`violation`), so write composition where
  it can be read: ❌ no parts hidden in state or config objects, no components
  passed around as values. A real exception goes on the line where the tag opens:
  `mvds-allow component-usage — <reason>`, and the reason is required. A new
  component needs `usage` rules, or `none` with why.
- ✅ **Every component/primitive is covered by a co-located `*.stories.tsx`** —
  one file per UI component (`button.stories.tsx`), while a cohesive primitive
  family may share one (the layout primitives live in `layout.stories.tsx`). (see
  Storybook below — it is a required verification gate, not optional docs).
- ✅ **Figma is a downstream mirror, synced only on request.** Code is the source
  of truth; the Figma file (MVDS Core) is updated via the Figma MCP **only when
  explicitly asked** — never automatically after a token/component change. ❌ No
  Code Connect (not used, not planned). One-way; see `docs/SYNC.md` and the
  `mvds-figma-token-sync` skill.

## Spacing — the 8 grid

Layout spacing is **multiples and fractions of 8** (better pixel density &
antialiasing): `4 (½×8) · 8 · 16 · 24 · 32 · 40 · 48 · 64 · 80 · 96`. The rule and
the rationale live in [`src/index.css`](src/index.css); the purge-safe class maps
live in [`src/components/layout/scales.ts`](src/components/layout/scales.ts).

Primitive props take **pixels** directly, so `gap={16}` reads as 16px and matches
the `space-16` Figma variable. The 8-grid governs **all** spacing — layout *and*
component internals (Button/Card are tuned to it). Tailwind's 4px base is just the
atomic unit; only icon glyph sizes and border-radius are exempt (dimensions, not
spacing).

## Layout primitives

shadcn ships none of these; they are this system's opinionated layout layer
([`src/components/layout/`](src/components/layout), barrel `index.ts`):

| Primitive | Use for | Key props |
|---|---|---|
| `Container` | page/section width + responsive padding | `size` (sm…2xl, prose, full) |
| `Stack` | vertical rhythm | `gap` (px), `align`, `justify` |
| `Inline` | horizontal cluster that wraps (toolbars, tag rows) | `gap` (px), `align`, `justify`, `wrap` |
| `Grid` | the column field (cascades across breakpoints) | `cols` (number or `{base,sm,md,lg,xl,2xl}`), `gap` (px gutter) |
| `GridItem` (alias `Col`) | a Grid child that spans columns | `span` (number or per-breakpoint object), `start` |
| `Spacer` | fixed gap or flexible push-apart | `size` (px), `axis` |

Responsive values use a **per-breakpoint object** (mobile-first): `cols={{ base: 4,
md: 8, lg: 12 }}`, `span={{ base: 4, lg: 6 }}`. Grid/GridItem are the only place
dynamic Tailwind classes are allowed — the `grid-cols-*`/`col-span-*` range is
safelisted via `@source inline(...)` in `src/index.css`. Everywhere else, static
classes only.

Compose layouts from these. Example: `<Grid cols={{ base: 1, md: 2, lg: 3 }} gap={16}>`.

## Storybook — first-class verification surface

Storybook is **not just human docs** — it is how components are verified. When you
add or change a component you **must** add/update its story, and it must pass here:

- **Accessibility** — `@storybook/addon-a11y` runs WCAG checks per story.
- **Render / interaction fidelity** — `@storybook/addon-vitest` runs stories as
  tests in real **Chromium via Playwright** (`vite.config.ts` test project).
- **Visual regression** — `@chromatic-com/storybook`.
- **Autodocs** — `@storybook/addon-docs` (`tags: ["autodocs"]`).
- **Agent access** — `@storybook/addon-mcp` lets agents drive Storybook directly.

**Specimen vs. component stories.** Foundation/specimen stories (palette, scales)
document tokens as data and may render intentionally low-contrast pairings (borders,
muted, swatches) — they scope axe `color-contrast` **off** via
`parameters.a11y.config.rules`. Contrast is enforced in **component** stories (real
usage context) and at the token level by `npm run check:contrast` — never gated on
a reference board.

Story requirements: enumerate every variant/state; exercise both **light and dark**
via the toolbar theme toggle (the decorator in `.storybook/preview.tsx`); import
nothing that bypasses the token layer.

## Code → Figma sync

One-way, re-runnable, **Figma Pro** (no Code Connect / no Variables REST write).
The link runs through the Figma MCP (`use_figma`, plugin-API). Target file: the
**MVDS** Figma file (`fileKey C20nU0mROzk3Zr0I9BELJF`, team "Beck Harris Design").
Full workflow + constraints: [`docs/SYNC.md`](docs/SYNC.md).

## Before you call a change done

**In a git worktree, run `npm install` there first.** A fresh worktree has no
`node_modules` of its own; commands appear to work because resolution walks up to
the parent checkout, but `npm test` fails (Playwright/Storybook resolve the setup
file by absolute path) and locally-installed CLIs like `openspec` are missing.
One `npm install` in the worktree fixes both — and is what puts every tool the
workflow needs on hand, including `npx openspec`.

```bash
npm run build              # tsc + vite — must pass
npm run check:contrast     # token-level WCAG AA on every pairing, light + dark — must pass
npm run check:principles   # machine-enforced golden rules (color/margin/flex-grid/component usage/story coverage) — must pass
npm run check:deps         # published dependency budget (tree size + no tooling-only deps) — must pass
npm run check:figma        # Figma mapping + manifest drift (code ↔ conventions ↔ figma.lock.json) — must pass
npm run check:release      # release drift: every feat/fix PR named in CHANGELOG, release not overdue, tag pushed, starter pin current — must pass
npm test                   # the gate scripts, then every story in headless Chromium + axe a11y, LIGHT + DARK
```

`npm test` is the gate: `test:scripts` (the node-side checks in
[`scripts/lib/`](scripts/lib)) first because it is fast, then render + interaction +
**WCAG color-contrast** checks on every story, run in **both** modes (`test:light`,
then `test:dark` via `VITE_SB_THEME=dark`). `npm run check:contrast` adds a token-level AA check on every
foreground/background pairing — independent of whether a component renders it. Fix
violations before shipping.

How those checks show up while planning, coding, testing, and after publish:
[`docs/VERIFICATION.md`](docs/VERIFICATION.md) (*How we enforce*).

**Golden rules are partly machine-enforced.** `npm run check:principles` is a
manifest-driven gate ([`principles.config.mjs`](principles.config.mjs)) that turns
several golden rules from prose into tests: no hardcoded color (hex / palette / `bg-white`
/ `rgb()`), no margins for spacing (only `mx-auto`), no raw `flex`/`grid` outside the
layout primitives, and one story per UI component (the layout family shares
`layout.stories.tsx`). Principles are **data** — a new rule is a new record — and each
carries a `scope` (vendored `ui/` and specimen stories are carved out where
appropriate). A genuine, justified exception is suppressed inline with a
`// mvds-allow <principle-id> — <reason>` comment on the offending line; bare
`// mvds-allow` suppresses every principle on that line. The same check runs at the
keystroke via the `principle-edit-guard` PostToolUse hook. The manifest is also the
spine of the planned per-context principle cascade (`resolveManifest`,
[`principles.resolve.mjs`](principles.resolve.mjs)) — principles will later vary by
company/experiment/product, so encode rules as data, not as hardcoded checks.

**The published dependency graph is budgeted.** `npm run check:deps` resolves
`dependencies` + peers and fails above a ceiling authored in
[`scripts/check-deps.mjs`](scripts/check-deps.mjs) (**55** today). It also fails any
`dependencies` entry that declares a `bin` and is imported nowhere under `src/` —
✅ **a CLI belongs in `devDependencies`, invoked with `npx`**, because every consumer
installs what sits in `dependencies`. That rule exists because `shadcn` sat there to
satisfy one `@import`, costing 302 packages (78% of the install) to ship ~1.6 KB of
static CSS; vendoring it and scoping the `radix-ui` umbrella to the six primitives
`src/` imports took the tree from 386 to 55. The ceiling has **no headroom on
purpose** — raising it is a deliberate line edited in the same PR that adds the
dependency, not a number that drifts. Vendored upstream CSS
([`src/shadcn-variants.css`](src/shadcn-variants.css)) is byte-compared against the
installed devDependency by the same check, so a stale copy is caught without a
network fetch.

**A gate must be able to fail — and every check must prove it can.** This repo's
signature defect is the *fail-open* gate: a rule that looks enforced and isn't.
Four shapes of it, all shipped, all green at the time:

- **A declaration nothing resolves.** `figma/conventions.mjs` mapped
  `"z-{level} → Sizing/z-{level}"` as a *sentence*; code had renamed the tokens to
  `--z-index-*` and no code read the sentence (#124). Same shape: a font-binding
  contract that named one variable where Figma carried two (#125), a variant-order
  claim the Plugin API cannot satisfy (#126).
- **An output nothing consumes.** `commitsBehind` was computed, typed, and read by
  nobody — and I twice justified a re-stamp by claiming a page rendered it (#127).
- **A check comparing the wrong thing.** Coverage that walked the declared list
  instead of the census (#115); T7 comparing a *resolved* font family when both
  variables resolve to the same string.
- **Asserting instead of evaluating.** A throwaway proof harness that asserted only
  on exit code, and so scored a crash as a pass.

So, three standing rules:

1. ✅ **A finite mapping is a record, never a sentence.** If the member list is
   closed, write `{ source, target, members }` and let the gate expand it — see the
   `RULES vs. MAPPINGS` note in [`figma/conventions.mjs`](figma/conventions.mjs).
   `check:figma` (M0–M6) resolves both sides against `src/index.css` and
   `figma/figma.lock.json`, and **M0 fails an unrecognised record rather than
   skipping it**. Rules over an open set stay prose, and say so.
2. ✅ **Anything emitted has a reader, or a reason.** Every key the snapshot
   generator writes must be named under `src/` or carry an entry in
   `EMITTED_BUT_UNREAD`
   ([`scripts/lib/snapshot-readers.mjs`](scripts/lib/snapshot-readers.mjs)) — a
   three-state census, like `notMirrored`. It runs inside `generate:snapshot`, so
   `npm run build` fails before an orphan reaches the committed artifact. A
   declaration in the `.types.ts` file is **not** a reader.
3. ✅ **A new check in `scripts/` ships with a case that fails without it.** Write
   the check as a pure function over its inputs in
   [`scripts/lib/`](scripts/lib) — never reading module-scope state or shelling out
   mid-check — and add a case to the co-located `*.test.mjs` that feeds it the bug
   it was written for. ❌ Never assert on an exit code alone: it cannot tell a
   reported error from a crash. Assert on what the check *said*.

**Working discipline.** Two rules about how the work gets done, both earned the
same way the gate rules were:

- ✅ **Verify, don't assert.** A number you write down is a measurement, not an
  impression — so compute it. A `componentSync` stamp went in claiming *150
  variants / 24 axes*; the real figures were **140 / 21**, eyeballed and wrong in a
  record whose whole job is to be true. A claim about a system you cannot see from
  here — Figma, the rendered page, CI's environment — is either checked against a
  primary source or **written down as an open question**, never filled in with the
  likely answer. (A re-stamp was twice justified by what "the landing page's
  `commitsBehind`" would show, about a field the page has never rendered.) ❌ Never
  report a check as passing from its exit code alone; read what it actually said.
  When a verification is genuinely out of reach, say so in the file and name who
  settles it — see the base-`Sizing/radius` note in
  [`figma/conventions.mjs`](figma/conventions.mjs).
- ✅ **Never destroy uncommitted work.** `git checkout -- <file>`, `git restore`,
  `git stash drop` and a plain overwrite all discard working-tree state with no
  undo, and a `git checkout figma/conventions.mjs` mid-test did exactly that to an
  hour of unstaged edits. Before any command that can discard the working tree,
  copy what it would destroy into the session scratchpad — and prefer not touching
  the repo at all: the pure functions in [`scripts/lib/`](scripts/lib) exist so a
  check can be exercised with crafted inputs instead of by mutating the repo and
  putting it back.

**Isolate experiments.** Never bundle throwaway/experimental edits (a token you're
trying out, a Chromatic probe) into a PR with real changes — put them on their own
branch so they can't merge by accident.

**Pre-1.0: breaking changes are fine; don't hoard compatibility.** MVDS is `v0.x`,
owner-gated, and code is the single source of truth — consumers compose primitives
in their own repos, and new DS surface is the founder's deliberate call. So when a
variant/prop/export is wrong, **remove or rename it outright.** ❌ Never keep a
deprecated alias "for compatibility" (e.g. a `secondary` that just duplicates
`muted`) — back-compat cruft reintroduces the exact bloat we prune, and there are no
external consumers to protect yet. A generic-library reviewer (e.g. Copilot) will
reflexively suggest deprecation shims; that default is **wrong for this repo's
stage** — prefer the clean break.

Figma is synced **only when explicitly asked** — not automatically after a change.

## Branch & PR workflow (always)

Every change rides this lifecycle. The agent owns it end to end — **except the
final approval, which is always the founder's.** Do not skip a step or wait to be
re-asked; this is the standing default for the repo. (A portable quick-reference
mirror lives in [`rules/github-workflow.mdc`](rules/github-workflow.mdc), adapted
from the experiment-hub rules — keep the two in sync.)

1. ✅ **One feature per branch.** Never bundle unrelated changes. Name the branch
   with a convention that describes the change — `feat/…`, `fix/…`, `docs/…`,
   `chore/…` — and carry that name through to the PR. Commits use
   conventional-commit style matching the branch type (`feat(scope): …`,
   `chore(scope): …`). ❌ Never commit straight to `main`.
2. ✅ **You create and push the PR** for the branch (`gh pr create`), with the
   branch's naming convention carried into the PR title. Open it as a **draft**
   while iterating and flag it ready once checks are green — ready is also the
   signal for Copilot review and for the first Vercel preview deploy (drafts get
   neither). ❌ **Never two open
   PRs for the same work item** — follow-ups push to the existing branch and get
   noted in the PR description, until the founder merges.
3. ✅ **Write a PR description that has both:** (a) a list of **all** the code
   changes in the PR, and (b) a summary of the **founder's original intent** for
   the change, in the founder's own framing as it was explained to you — the
   *why*, not just the *what*. ❌ No test plan unless it's an actual automated
   test the PR implements.
4. ✅ **Watch for Copilot review comments/suggestions.** Surface every one to the
   founder for approval first — ❌ never act on them unilaterally. Once approved,
   ✅ **reply on each review thread** (with the fix commit SHA) **and mark that
   thread resolved in the same pass** — the two go together whatever the outcome:
   fixed, declined with a reason, or already true. ❌ Never leave a replied-to
   thread open; a PR showing open threads that are actually settled hides the
   ones that aren't, and a finding's open decision belongs in the PR description,
   not parked in a thread. ❌ Not a standalone PR comment. Evaluate each on its
   merits against *these* house rules, not generic-library defaults (see the
   pre-1.0 note above — Copilot will suggest compat shims and pristine-shadcn
   habits that this repo rejects).
5. ✅ **Verify what Copilot actually landed — don't trust a "Done" comment.** The
   `copilot-swe-agent` may claim a fix and reference a commit that never reached the
   PR branch. Always confirm against the real branch tip (`git log`/diff the head
   SHA) before treating a suggestion as resolved. **Fold any approved changes back
   into the same PR**, and note the additional commits in the PR description so it
   stays a complete record.
6. ✅ **When all checks come back green, flag the PR as ready to review.** ❌ Never
   approve or merge it yourself — **the founder always gives final approval.**
7. ✅ **After the PR merges, clean up what shipped.** Once main is pulled, nothing
   from the branch should linger: remote-tracking refs pruned, the session
   worktree removed, the local branch deleted. The
   [`.githooks/post-merge`](.githooks/post-merge) hook automates this on every
   `git pull` into main — it only touches branches that were *genuinely
   merged* (tip reachable from main but not on its first-parent chain; a fresh
   session worktree with no commits sits on an old main tip and never
   qualifies, so an active session can't be collateral), and only ever uses the safe forms (`git branch -d`,
   non-forced worktree remove), so a worktree with uncommitted changes is
   *warned about, never deleted*; inspect those by hand (uncommitted work in a
   "merged" worktree is usually a stale regen of a generated file, but confirm
   before forcing). A worktree it can't read counts as uncommitted, and a
   registration whose folder is gone is *reported, never pruned*: git can't tell
   a deleted worktree from a moved one, so settle it by hand with
   `git worktree repair <new path>` or `git worktree prune`. ❌ Never leave merged
   branches/worktrees to accumulate — stale checkouts hide unshipped work and
   made this rule necessary.

## Map of intent

- [`src/index.css`](src/index.css) — token layer: colors (light/dark), 8-grid
  spacing, breakpoints, type ramp. **The single source of truth.**
- [`src/components/layout/`](src/components/layout) — layout primitives + `scales.ts`.
- [`src/components/ui/`](src/components/ui) — vendored shadcn (don't hand-edit).
- [`components.config.mjs`](components.config.mjs) — every component's manifest,
  gathered from beside its source: `usage` (how it may be used, checked and
  shipped to apps) and `figma` (how it is mirrored, ours only).
- [`docs/SYNC.md`](docs/SYNC.md) — code→Figma workflow & Pro-tier constraints.
- [`docs/VERIFICATION.md`](docs/VERIFICATION.md) — How we enforce (plan → code → test → world).
- [`docs/SECRETS_RUNBOOK.md`](docs/SECRETS_RUNBOOK.md) — GitHub Actions secrets: the
  1Password `BHD Labs` vault is the master copy, `npm run sync:secrets` pushes it
  out, [`scripts/secrets.manifest.mjs`](scripts/secrets.manifest.mjs) is the
  registry. ❌ Never set a secret in GitHub's UI by hand — add a manifest row and
  a vault item.
- [`openspec/`](openspec/) — propose → specs → discovery (eval) → design
  (Figma + eval delta) → tasks → apply loop (`mvds-default`, forked from the
  hub's `experiment-hub-lite`, which remains as the archived mirror; see
  `openspec/README.md`).
- [`README.md`](README.md) — overview for humans.
