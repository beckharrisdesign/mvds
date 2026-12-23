# Add component manifests: one file per component, covering how it's used and how it's mirrored

## Human anchor

> "each component declares its own usage contract (allowed and disallowed props,
> required parts/children, required parent it must sit inside), and every place it
> is used is checked against that contract. MVDS today has system-wide principles as
> blocking CI tests; this adds a per-component contract layer to the manifest so the
> gates catch component misuse, not just token drift."

> "a gate that can't resolve a component (aliases, barrels, packages) should fail
> loudly"

> "can we unify the model to just call it another manifest, but for components this
> time? I'm wary of yet another kind of doc"

## Outcomes

- **Who:** agents and people building UI from MVDS, in this repo and in the Labs
  experiments that install it.
- **Job:** find out that a component is being misused while writing the code, with
  the reason and the fix, and find everything MVDS knows about a component in one file.
- **Done when:**
  1. Every component file in `ui/`, `forms/`, `blocks/` and `layout/` (26 today) has one
     manifest beside it, and `figma/components/` is gone.
  2. Every component exported from `src/index.ts` (49 today) has usage rules in a
     manifest, or a recorded reason it doesn't need any.
  3. `npm run check:principles` fails on misuse and names the file, the line, the
     component, the reason and the fix. The edit hook says the same at the keystroke.
  4. An MVDS component the gate can't trace to a manifest **fails** the gate. It is
     never skipped.
  5. `npm run check:figma` reports the same coverage as before the move: 20 mirrored,
     6 not mirrored.
  6. The usage rules ship in the npm package, so a consuming app can read them and run
     the same check.
- **Not doing:**
  - Changing any component's API or look. The Button height gap below is its own
    change, and it lands first.
  - Changing the Figma file, or growing the mirror. The Figma data moves; it doesn't
    change.
  - Editing experiment-hub. Adoption there is its own change, in that repo.
  - Restating what TypeScript already enforces.
  - systomic's other rules (motion, cursor, date handling and so on).
  - Wiring the company → experiment → product cascade.
  - A new Storybook page or landing-page section for component manifests.

## Why

**The current gate reads lines, so it can't see composition.** All 10 enforced
principles are a regex over source lines or a "does this sibling file exist" check.
Neither can tell that a `RadioGroupItem` has no `RadioGroup` around it.

**TypeScript covers only part of the gap.** It already requires `Field`'s `label` and
`TableScrollRegion`'s accessible name. It can't express "must sit inside", and the
components spread native props, so `style` and any `className` always type-check.

**Misuse is already in the consumers.** Measured 2026-12-21 against experiment-hub
`6e2d623`:

| Finding | Where | What it says |
| --- | --- | --- |
| `CardDescription` used 8 times with no `Card` anywhere | `svg-to-stitch` | Real misuse: a card part borrowed as small muted text |
| 47 of 145 `Button`s override their height | 33 in `pdf-metadata-viewer`, 12 of 12 in `exec-function-assessment`, 1 each in `estate-sale-planner` and `svg-to-stitch` | Probably **our** gap: most of them reach for a 44–48px touch target, and Button stops at 40 |

The second row is a warning about this change. A usage rule that banned height overrides
would turn four experiments red for working around something MVDS doesn't offer.
Usage rules should describe misuse, not punish a missing size.

**A second file per component would be one too many.** 20 of the 26 component files already
have a manifest, in `figma/components/`. Adding a separate usage file would mean two files
to keep in step, and two lists of which components are covered.

## What changes

### 1. One manifest per component, beside the component

`button.manifest.mjs` sits next to `button.tsx` and has two sections:

| Section | Answers | Comes from |
| --- | --- | --- |
| `usage` | How may this be used? | New |
| `figma` | How is it mirrored, or why isn't it? | Moved from `figma/components/*.figma.mjs`, plus the six `notMirrored` reasons |

That leaves two kinds of manifest to know about:

- **Principles manifest** (`principles.config.mjs`): rules for the whole system. It gains
  one record, `component-usage`, which turns the usage check on. Severity and scope work
  like every other principle's.
- **Component manifests**: everything about one component.

A root `components.config.mjs` lists them, replacing `figma/components.config.mjs`.
System-wide Figma files stay in `figma/`: `conventions.mjs`, `figma.lock.json` and
`exports/`.

| Option | For | Against |
| --- | --- | --- |
| All inline in `principles.config.mjs` | One file | It holds system-wide rules. 49 components would bury them |
| JSDoc tags in the `.tsx` (systomic's way) | Closest to the code | `npx shadcn add` overwrites `ui/` files, taking the tags with it. The built JS drops comments |
| A usage file beside each component, Figma manifests left alone | Smaller change | Two files per component with nearly the same job |
| **One manifest per component, two sections** | One place to look, one coverage list, survives a shadcn re-add | Moves 20 files, and everything that reads them |

### 2. The `usage` fields

| Field | Means | Example |
| --- | --- | --- |
| `component` | The exported name. A file can export several | `RadioGroupItem` |
| `inside` | Needs one of these ancestors | `["RadioGroup"]` |
| `parts` | Must contain these | `Select` → `SelectTrigger`, `SelectContent` |
| `props.disallow` | Not allowed, optionally only `when` another prop has a value | settled per component in design, from the read-only run in section 6 |
| `props.allow` | The only values allowed, where the type is looser than the intent | same |
| `reason` | Why, on every rule | shown on failure |
| `fix` | What to do instead, on every rule | "Use `text-small text-muted-foreground`" |

**`usage` never repeats a component's options.** The code defines Button's sizes, and the
`figma` section already lists them for the mirror. `usage` only says when an option is
wrong to use.

Usage rules are checked against the code too. A rule naming a component, part or prop
that doesn't exist fails, following `declarations-must-resolve`.

### 3. How the existing gates read them

- **`check:principles`** gets one new check kind that parses the JSX.
  `principles.types.ts` already reserves a place for an AST check. The parser is
  a new devDependency, bundled into the check (design D6).
- **The edit hook** needs no new wiring: it already runs `check:principles --file`.
- **CI** needs no new job: `check:principles` already blocks.
- **`check:figma`** makes the same checks as today, reading each manifest's `figma`
  section from its new home.
- **`mvds-allow component-usage — <reason>`** stays the escape hatch.
- **`test:scripts`** gets a failing case for every rule type and every import shape
  below, as AGENTS.md requires.

### 4. When the gate can't tell, it says so

Every use of an MVDS component ends in one of four results:

| Result | Meaning | Gate |
| --- | --- | --- |
| Pass | Usage rules found and met | green |
| Violation | Usage rules found and broken | **red** |
| Unresolved | Comes from MVDS, but can't be traced to a manifest | **red** |
| Unproven | Usage rules found, but the answer is outside what the gate can follow | **red**, unless traced through the wrapper or allowed with a reason |

*Unproven* is needed because correct code can look wrong. In our own stories,
`RadioGroupItem` sits in a local `Option` wrapper and `SelectContent` in a local
`Fruits` wrapper, each rendered inside the right parent. The gate has to follow local
wrappers. `asChild` is similar: `estate-sale-planner` correctly puts the `aria-label` on
the child link, not on the `Button`.

The resolver must have a planted violation for each import shape: relative path, `@/`
alias, a different alias, barrel, renamed import, renamed re-export, namespace import,
the npm package, and a path that doesn't exist. It also fails if it finds **zero** MVDS
components where it expected some. All six component-importing experiments use plain
named imports from the package today, so that shape comes first.

**What I could check about systomic:** its 0.6.0 source defaults to one alias (`@/` →
`src/`) and returns `null` when an import doesn't resolve. The prop check then finds no
policy and reports nothing. That fits the "silently missed 5 of 9" result, but I have
**not reproduced that number**: the article's site is blocked from this session, and I
haven't run systomic.

**Build it, don't adopt it.** systomic would bring Oxlint in as a second lint engine
beside the manifest, read its rules from JSDoc, and still need a loud-failure layer
around it. We borrow the idea of rules declared per component.

### 5. How agents get them

1. **At the keystroke:** the hook returns the violation, reason and fix. This matters
   most, because it doesn't rely on the agent having read anything.
2. **Before writing:** `AGENTS.md` gets one golden rule and a pointer to the component
   manifests.
3. **In a consuming app:** the package exports the `usage` sections as JSON, and
   `docs/CONSUMING.md` says where to find them. The `figma` sections don't ship.
4. **Maybe later:** Storybook's MCP addon is already installed and could serve them.
   Not verified, so not promised here.

### 6. The 7 Labs experiments

The seven consumers, confirmed by Katy:

| Experiment | Files importing MVDS | Component uses |
| --- | --- | --- |
| `estate-sale-planner` | 32 | 218 |
| `exec-function-assessment` | 11 | 121 |
| `pdf-metadata-viewer` | 18 | 74 |
| `svg-to-stitch` | 3 | 41 |
| `pdf-to-calendar` | 1 | 26 |
| `generative-sandbox` | 3 | 12 |
| `image-dithering` | 0 | 0 (uses `tokens.css` only, so usage rules don't apply) |

- **Today none of them run any MVDS gate.** The package publishes only `dist-lib`, and
  the principles aren't in it.
- **One bump reaches six at once.** They share the hub's root `^0.5.0` dependency.
  `image-dithering` pins its own `0.5.0`.
- **So nothing turns red by surprise.** This change ships the usage rules and a runnable
  check. The hub switches it on in its own change, reporting first and blocking later.
- **They are the test set.** Before a usage rule ships, it runs against these six
  read-only. Each hit is sorted into real misuse, wrong rule, or MVDS gap.

## Capabilities

### New Capabilities

- `component-manifests`: every component has one manifest beside it. The existing gate
  holds every use to its usage rules, and those rules and the check ship in the package.

### Modified Capabilities

- `figma-coverage-gate`: same checks and same coverage, read from each component
  manifest's `figma` section instead of `figma/components/`.

## Impact

- **New:** `components.config.mjs`, one `*.manifest.mjs` per component file (20 moved, 6
  new), and the usage check with its tests in `scripts/lib/`.
- **Removed:** `figma/components/` and `figma/components.config.mjs`. No alias stays behind.
- **Changed for usage:** `principles.config.mjs`, `principles.types.ts`,
  `scripts/check-principles.mjs`, `package.json` exports, `tsup.config.ts`, `AGENTS.md`,
  `docs/CONSUMING.md`, `docs/VERIFICATION.md`, `CHANGELOG.md`.
- **Changed for the move:** `scripts/check-figma-manifest.mjs`,
  `scripts/generate-manifest-snapshot.mjs`, `scripts/lib/figma-*.mjs` and their tests,
  comments in `figma/conventions.mjs`, `docs/SYNC.md`, and the
  `mvds-figma-component-sync` skill.
- **Dependencies:** no new runtime package. `check:deps` is at 50 of 55. The parser is
  bundled, so consumers install nothing extra (design D6).
- **Versioning:** a new `error` principle is a **minor** bump, and a new check kind bumps
  the manifest schema version (`docs/VERSIONING.md`).
- **Site:** the new principle appears in the existing principles list, because that list
  renders from the manifest. No new UI.
- **Depends on:** the Button size change (decision 4). Landed 2026-12-22, in #153 and #154.
- **Table work:** `add-table-controls` adds Table parts and plans entries in
  `figma/components/`. Whichever change lands second writes them in the new place.

## Decisions

Approved by Katy, 2026-12-21:

1. **Location:** a data file beside each component, plus a root list.
2. **Unproven = red.** Any use the gate can't prove correct fails.
3. **The check itself ships to the experiments**, not only the rules.
4. **A bigger Button size is its own change, and goes first.** Usage rules don't ship
   until it has landed. That change picks the size: 44 is off the current control sizes
   (24/32/40) and off the 8-grid; 48 is on it.
5. **The seven consumers** are the ones listed in section 6.
6. **One manifest per component**, with `usage` and `figma` sections. It replaces the
   separate contract files first proposed here.

## Figma round

N/A, no UI. This change moves and adds data, a check and package exports; no component or page is
redesigned. If that changes, each round gets its own new page.

## Optional links

- systomic: <https://github.com/iduuck/systomic> (npm `systomic@0.6.0`, MIT)
- Coverage I haven't read: <https://news.sulat.com/2026/12/08/systomic/>
- The census pattern this follows: `openspec/specs/figma-coverage-gate/spec.md`
- Consuming docs: `docs/CONSUMING.md`
- Versioning: `docs/VERSIONING.md`
- House rules: `AGENTS.md`
