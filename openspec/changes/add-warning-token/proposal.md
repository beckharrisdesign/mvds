## Human anchor

> "check simpleseedorganizer with MVDS for text and color alignment"

That audit came back with one gap on the MVDS side rather than the app's:
Simple Seed Organizer (SSO) uses amber for warnings, and MVDS's status triad
has no `warning`. Asked whether to add one as the first change through the
Figma-before-eval trial (#147), the founder answered:

> "yes"

## Outcomes

- **Who:** agents and people building experiment UI on MVDS, starting with the
  SSO migration in experiment-hub.
- **Job:** say "this needs your attention, but nothing is broken" with a
  token, the same way `success` and `destructive` say good and bad today,
  instead of reaching for `amber-*`.
- **Done when:**
  1. `--warning` / `--warning-foreground` exist in `src/index.css`, authored in
     light **and** dark, exposed as `bg-warning`, `text-warning`,
     `bg-warning text-warning-foreground`.
  2. `npm run check:contrast` checks `warning-foreground` on `warning` and
     `warning` on `background` (and on `card`), and passes AA in both modes.
  3. The three surfaces SSO actually uses amber for have an MVDS answer, with
     stories, light + dark: a **Badge** `warning` variant, a warning **Callout**
     (MVDS's alert-shaped block), and a **Field** warning message (non-blocking,
     unlike `error`).
  4. AGENTS.md's golden rule reads as a four-way set (success · warning ·
     neutral · destructive), with one line on when warning is right and when
     it isn't.
- **Not doing:**
  - No new `Alert` component. `Callout` is the alert-shaped surface MVDS has;
    whether it grows a tone axis or a sibling is a design-round question, not
    a new component here.
  - No `info` token. SSO doesn't need one and "neutral" already covers it.
  - No SSO migration. That happens in experiment-hub, against the published
    package, after this ships.
  - No Figma Core token sync unless the founder asks (docs/SYNC.md).
  - No gradation scale (`warning-1…5`) for warning. The triad doesn't have one
    either.

## Why

**SSO's amber does two different jobs, and only one of them is a warning.**
Of its ~20 amber uses, the banners ("You've reached your seed limit", "AI
extraction limit … Resets Jan 3") and the queued-item notes are warnings: a
limit reached, nothing lost, an action available. But the form's "Name is
required" is amber too, and that is a validation **error**: the submit is
blocked. Without a token that says what warning *means*, the hue gets used
wherever red feels too loud. A token that says it closes that gap for every
experiment, not just this one.

**Amber is the hardest status hue to make AA.** SSO's most common amber
text, `amber-600` (`#d97706`), is **3.19:1** on white and **3.07:1** on
`amber-50`. White text on amber fails too. A token has to be dark enough to
be text-safe in light mode, which pulls it toward brown. That trade-off is the
reason to decide it once, here, under `check:contrast`, rather than in every
app.

**Measured, not guessed** (`scripts/color.mjs`, same math as the gate):

| Candidate | On white | `-foreground` on it | On its own 10% tint |
| --- | --- | --- | --- |
| light `oklch(0.54 0.14 62)` (`#a65700`) | 5.25:1 | 5.03:1 | 4.58:1 |
| dark `oklch(0.8 0.15 75)` (`#f5ae39`) on `oklch(0.145 0 0)` | 10.38:1 | 9.39:1 (`0.205` fg) | 8.11:1 (15% tint) |

These are the rough round's starting values. The design rounds can move them;
the gate decides.

## What changes

- `src/index.css`: `--warning`, `--warning-foreground` in `:root` and `.dark`;
  `--color-warning*` in `@theme`.
- `scripts/check-contrast.mjs`: the new AA pairs.
- `src/components/ui/badge.tsx`: `warning` status variant, beside the triad.
- `src/components/blocks/callout.tsx` and `src/components/forms/field.tsx`:
  a warning treatment. The rough round (01.0) proposes a `tone` on Callout and
  a `warning` prop on Field; **both shapes are open** until the eval and 02.0.
- Stories for each, light + dark. Foundations color story shows the new token.
- `figma/conventions.mjs`: a `bg-warning/N` tint makes `check:figma` M5 fail
  until `warning` is either a `tints` member (which M2 then holds to a
  `Color/warning-tint` variable in `figma.lock.json`, so it needs a Core sync)
  or a `notMirrored` entry with a reason. Which one is a founder call at
  design time.
- AGENTS.md: the golden rule and the contrast rule name `warning`.

## Capabilities

### New Capabilities

- `warning-status`: a `warning` intent token, text- and solid-safe in both
  modes, with Badge, Callout and Field treatments.

### Modified Capabilities

- None. The gradation scale is untouched.

## Impact

- **Consumers:** additive. Nothing existing changes colour.
- **Gates:** `check:contrast` gains pairs. `check:figma` needs the tint
  decision above before it can pass.
- **Dependency budget:** unchanged.
- **Release:** a `feat`, so it lands in the next CHANGELOG (`check:release`).

## Figma round

> Rough first round, made with this proposal and before the eval
> (`rules/figma.mdc`).
>
> **Library check, open question:** the plugin-API listing
> `figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync()` returned `[]`
> in this file even though MVDS Core is added (Figma's Manage libraries dialog
> says "Added via draft defaults", and the MCP `get_libraries` agrees). So the
> `rules/figma.mdc` gate check gives a false negative for draft-default
> libraries. Reported to Figma. Whether the rule should switch to
> `get_libraries` is the founder's call. A surface question (token + three components), so a
> design file, not a board.

| Item | Value |
| --- | --- |
| File | [add-warning-token](https://www.figma.com/design/r9AKGGSkbWrl1njlV6hQkb) (`r9AKGGSkbWrl1njlV6hQkb`), Beck Harris Design team |
| `0.0 As is` | page `0:1`, frame `1:2`: SSO's amber surfaces as they ship today: limit banner, required-field line, queued-item note, admin pills, usage meter |
| `01.0 Propose: add-warning-token` | page `5:29`, frames `5:30` (Light) / `5:76` (Dark): rough, not eval-conditioned. Status swatches, Badge `warning`, Callout `tone="warning"`, Field warning message |
| Library | MVDS Core added to the file (team draft default; `get_libraries` lists it under `libraries_added_to_file`). Core Tokens/Scales bound by key. `warning`, `warning-foreground`, `warning-tint` live in a local **Proposed — not in MVDS Core** collection, flagged as reference per `rules/figma.mdc`. |

## Optional links

- SSO source (as-is reference): experiment-hub
  `experiments/simple-seed-organizer/prototype/app` — `app/HomeClient.tsx:249`,
  `components/AddSeedForm.tsx:769`, `:1535`, `components/BatchImport.tsx:617`,
  `app/pricing/page.tsx:115`, `app/admin/AdCampaignClient.tsx:263`, `:553`,
  `components/Profile.tsx:675`
- Consuming / theming docs: `docs/CONSUMING.md`, `docs/THEMING.md`
- Figma sync: `docs/SYNC.md`
- House rules: `AGENTS.md`
