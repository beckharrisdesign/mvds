# add-component-manifests — design

## Context

The approved specs ask for one manifest per component, a check that never passes a use it
couldn't check, and both shipped to the experiments. Discovery took the N/A path. The
design work here is the manifest shape, the rules themselves, how the check traces a
component, and how the 20 Figma manifests move.

**The rules below were tried, not guessed.** I wrote a throwaway prototype and ran it
read-only over MVDS and experiment-hub `6e2d623`:

| Scanned | Component uses | Violations | Unproven | Time |
| --- | --- | --- | --- | --- |
| MVDS `src/` and the starter app (rerun 2026-12-22, with the bigger Button in) | 483 | 0 | 4 | about 0.1s |
| experiment-hub (all apps and shared components) | 572 | 8 | 0 | about 0.6s |

- The 8 are the known `CardDescription` misuse in `svg-to-stitch`. All are real.
- The 4 are one pattern in our own stories, `<Input {...args}>`. D4 settles it.
- 80 of the hub's 572 uses sit outside the seven experiments, in three shared components
  and a dev page. They're clean.
- A planted file confirmed that each rule type goes red, and that correct wrappers pass.
- The prototype tried only package, relative, renamed and namespace imports. The other
  import shapes in the specs are still to be proven, by tests written first.
- It ran before the `Grid` limits were added. I checked those separately: 36 values, none
  dynamic, none out of range.

## Goals / Non-Goals

**Goals:** one file per component; rules with no false alarms on today's code; a check that
works the same here and in a consuming app; a Figma move that provably changes nothing.

**Non-Goals:** everything in the proposal's "Not doing", plus rules about class names or
inline `style` (D3).

## User flow / IA

1. An agent saves a file. The edit hook reports misuse with the reason and the fix.
2. CI runs the same check on the whole repo.
3. In an experiment, `mvds-check` runs in report mode until the app chooses to block.

A failure reads like this:

```
app/svg-to-stitch/SewOrder.tsx:95  CardDescription  violation
  Needs a Card around it. It's the supporting line of a card, not a text style.
  → Use <p className="text-small text-muted-foreground"> for small muted text.
```

## Visual design / Figma

| Item | Value |
| --- | --- |
| Figma file and pages | **N/A — no UI**, consistent with discovery |
| Libraries | MVDS Core unchanged, no sync scheduled |
| Status | approved by Katy, 2026-12-22 |

## Eval Summary → Proposal

N/A. Discovery ran no eval.

## Eval Delta (1.5)

N/A. There is no baseline.

## Decisions

### D1 — Manifest shape

```js
// src/components/ui/radio-group.manifest.mjs
export default {
  usage: [
    {
      component: "RadioGroup",
      rules: [{ parts: ["RadioGroupItem"], reason: "…", fix: "…" }],
    },
    {
      component: "RadioGroupItem",
      rules: [{ inside: ["RadioGroup"], reason: "…", fix: "…" }],
    },
  ],
  figma: { /* today's radio-group.figma.mjs, unchanged */ },
}
```

- A component with no rules says why: `{ component: "Label", none: "…" }`.
- A component that isn't mirrored says why: `figma: { mirrored: false, reason, props }`.
- `components.config.mjs` at the root imports all 26. The gates compare it with the files
  on disk, so a manifest that isn't listed fails.

### D2 — The rules

31 of the 49 exports get rules.

| Component | Rule |
| --- | --- |
| `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | Inside `Card` |
| `CardAction` | Inside `CardHeader`, whose grid positions it |
| `Card` | No `onClick`: a clickable `div` can't be reached by keyboard |
| `Badge` | No `onClick`, unless `asChild` puts it on a real button or link |
| `RadioGroup` / `RadioGroupItem` | Needs an item / inside `RadioGroup` |
| `Select` | Needs `SelectTrigger` and `SelectContent` |
| `SelectTrigger`, `SelectContent` | Inside `Select` |
| `SelectValue` | Inside `SelectTrigger` |
| `SelectItem`, `SelectGroup`, `SelectSeparator` | Inside `SelectContent` |
| `SelectLabel` | Inside `SelectGroup` |
| `TableScrollRegion` | Needs a `Table` |
| `Table` | Inside `TableScrollRegion`; needs `TableHeader` and `TableBody` |
| `TableCaption`, `TableHeader`, `TableBody` | Inside `Table` |
| `TableRow` | Inside `TableHeader` or `TableBody` |
| `TableHead`, `TableCell` | Inside `TableRow` |
| `TableEmpty` | Inside `TableBody` |
| `Grid` | `cols` from 1 to 12 |
| `GridItem`, `Col` | Inside `Grid`; `span` and `start` from 1 to 12 |
| `Input` | `type` is a text-like, date, time or file type. Checkbox and radio have their own components |

The `Grid` limits matter because the type accepts any number, but `src/index.css` only
generates classes for 1 to 12. `cols={16}` compiles and silently does nothing. A test
compares the rule with that list, so the two can't drift.

**The other 18 record a reason instead:** `Button`, `Label`, `Checkbox`, `Switch`,
`Textarea`, `Field`, `Dropzone`, `Stack`, `Inline`, `Container`, `Spacer`, `Section`,
`Layer`, `Chrome`, `Hero`, `MediaFrame`, `Blockquote`, `Callout`.

### D3 — No rules about `style` or class names yet

- **`style`:** 14 uses in the experiments. At least three are right: a swipe animation, and
  two that set `Chrome`'s documented size tokens. A ban would punish correct code.
- **Button height:** the five fields can't express "no height class", and banning it would
  turn 47 Buttons red. 0.7.0 gives them a size to move to (`xl`, `icon-xl`), but the hub
  hasn't switched yet. Once it has, a height rule is worth its own proposal.

**Decision 4 is met.** The bigger Button landed first, in #153 (0.7.0) and #154 (long
labels wrap, not released yet).

### D4 — How a use is traced

The check reads every file in the project, then follows each use:

| It meets | It does |
| --- | --- |
| A local component around or inside the use | Looks at what that component renders, and where its `children` go |
| A part rendered alone in a local component | Checks every place that component is used. All must be correct |
| JSX kept in a variable, or returned by a helper | Follows it to where it's rendered |
| `{...props}` passed on by a local wrapper | Checks what each caller passes |
| `{...args}` in a story | Reads the story's own `args` |
| A conditional value such as `show ? "text" : "password"` | Checks both sides |

**It reports *violation*** when it reaches the top of the tree without finding the parent.

**It reports *unproven*** when a rule depends on something it can't see: a component passed
as a value, a spread from outside the project, or a value known only at runtime.

**A component from another package counts as a plain element.** It can't supply or hide an
MVDS parent, because it can't contain MVDS. One whose package depends on MVDS is unresolved
(D5). The first draft called these unproven, which would have flagged every animated or
linked wrapper.

- `asChild` doesn't need special handling. No rule asks for an attribute that could sit on
  the child.
- An error in a wrapper names both the part and the caller. The edit hook reports it when
  either file is the one being edited, so `--file` still reads the whole project.

### D5 — How imports are resolved

- **Order:** relative paths, then aliases from the nearest `tsconfig.json` or
  `jsconfig.json` (including `extends`), then packages.
- **Unresolved:** a path that doesn't exist, or a component from an import that matches no
  file, alias or listed dependency.
- **A package that itself depends on MVDS** is also unresolved unless its source is in the
  scan, because it could be re-exporting our components.
- **Cross-check:** a plain text search counts files that import MVDS. If the resolver finds
  none of their components, the check fails. This is what catches the resolver itself
  breaking.
- **An app that imports no MVDS components**, such as `image-dithering`, passes and says
  "0 uses".

### D6 — The parser is bundled, not borrowed from the app

**Decided:** bundle `@babel/parser` (MIT) into the shipped check, as a devDependency here.

The proposal expected to use TypeScript, ours and each app's. That no longer holds: npm's
current TypeScript is 7.1.2, whose main entry only exposes its version. The parsing API
moved. MVDS is on 6.0 and the hub on 5.9, so a check built on it would break when either
upgrades.

| Option | For | Against |
| --- | --- | --- |
| The app's TypeScript | Nothing to ship | Breaks at version 7 |
| TypeScript as a dependency | Known version | A large runtime dependency for every consumer |
| **Bundled `@babel/parser`** | Same parser everywhere, no new package for consumers | About 300 KB more in the package (80 KB compressed), against 120 KB today |

**Version 7, not 8.** Babel 8 needs Node 22.18 or later. Version 7 runs on the older Node an
app may still be on.

It parsed all 511 files across both repos without an error. The bundle is only read by the
check, so it never reaches an app's browser code.

### D7 — What ships

- `@beckharrisdesign/mvds/component-usage.json`: the `usage` sections and the MVDS version.
- `mvds-check`: a command that comes with the package. An app adds a script:

```json
"check:mvds": "mvds-check app components --report"
```

- **With `--report`** it lists everything and succeeds. **Without it**, findings fail.
- Crashes, unreadable rules and bad arguments fail in both modes.
- The file is `.mjs`, because apps point Tailwind at our `.js` files and shouldn't scan a
  parser.

**As built:** the package goes from 117 KB to 498 KB unpacked (130 KB to download). The
command is 366 KB of that, against the 300 KB guessed in D6, and the rules are 14 KB.
Checking MVDS takes about 0.3 seconds. The experiments' 436 files take about 1.4,
which misses the "under a second" goal. The full `check:principles` run
takes under two seconds, because it also asks TypeScript whether every prop a rule names exists.

### D8 — One engine, two front doors

`scripts/lib/component-usage.mjs` holds the check as pure functions over files and rules.
`check:principles` and `mvds-check` both call it.

- `principles.config.mjs` gains the `component-usage` record with a new check kind of the
  same name. The manifest schema version goes from 1 to 2.
- `mvds-allow component-usage — <reason>` goes on the line where the tag opens. For this
  rule the reason is required, and a bare `mvds-allow` doesn't count.

### D9 — Moving the Figma manifests

1. Save the output of today's 20 manifests and 6 exclusions.
2. Move each one into its component's `figma` section without changing its values.
3. Prove the before and after are deeply equal, and `check:figma` still reports 20 and 6.
   Button's entry carries `xl`, `icon-xl` and the `link` underline (#155) across as they are.
4. Delete `figma/components/` and `figma/components.config.mjs`. Update every reader,
   including error messages that name the old path, the underline check added in #155, and
   the one line in `openspec/specs/button-sizes/spec.md` that names Button's old file.
5. Search for the old paths. Only the changelog, archived changes and this change's own
   documents may still name them.

The move is its own commit, before any usage rule, so it can be reviewed alone.

## Risks / Trade-offs

- **The check is new code that can be wrong quietly.** Tests plant every rule through every
  import shape and assert on the message. D5's cross-check covers the resolver. During the
  build a second reviewer spent a session trying to get past the first version and found
  about forty silent passes, as many false alarms and a crash. All are fixed but one, and
  176 snippets from that and a second round are now tests (`component-usage.cases.test.mjs`).
- **Known limits.** It doesn't notice an object changed by a function from another package,
  an `import()` whose path is built at runtime, or a `RadioGroup` whose only item sits in a
  second `RadioGroup` nested inside it.
- **"All callers must be correct" can point at a wrapper when one caller is wrong.** The
  message names the caller.
- **New patterns will be unproven at first.** The prototype found none in the experiments,
  but new code will. Each one gets traced or allowed with a reason, never ignored.
- **A rule can be wrong for a case nobody has hit.** Report mode comes first in the hub, and
  fixing a rule is a patch release.
- **`add-table-controls` adds Table parts.** Whichever change lands second writes their rules.
