# add-component-manifests: tasks

> **Nothing to review in Figma or Storybook.** This change has no UI. What to try instead
> is in 4.7.

Built on PR #150, in three groups of commits: the Figma move (3A), the usage check (3B to
3D), then the package (3E). The move can be reviewed on its own.

## 1. User outcomes (from spec scenarios)

**Someone building with MVDS**

- [x] 1.1 An agent that saves a `CardDescription` outside a `Card` is told straight away: the file, the line, why, and what to use for small muted text (*An agent uses a card part with no card*)
- [x] 1.2 Someone with a real exception can record it on the line with a reason, and other mistakes in the same file still fail (*A real exception is recorded*)
- [x] 1.3 Someone who puts a part in their own wrapper, and uses the wrapper correctly, passes with nothing to add (*Correct code sits inside a local wrapper*)
- [x] 1.4 Someone whose import can't be traced sees **unresolved** and the import's name, never a silent pass (*A component arrives through an alias the gate doesn't know*)
- [x] 1.5 Someone whose code the check can't follow sees **unproven**, what it couldn't tell, and how to settle it (*The gate can't see where a wrapper is used*)

**Someone changing MVDS**

- [x] 1.6 Someone who exports a new component with no usage rules is stopped, and told both ways to settle it (*Someone exports a new component without usage rules*)
- [x] 1.7 Someone who renames a prop that a rule mentions is told which manifest is out of date, and the old name (*Someone renames a prop that a usage rule mentions*)

**An experiment that installs MVDS**

- [x] 1.8 An agent there can find every usage rule in the installed package, with its reason and fix (*An agent in a consuming app looks up a component*)
- [x] 1.9 The check gives the same reason and fix there as it does here (*A consuming app misuses a component*)
- [x] 1.10 An app that upgrades and changes nothing else builds as before (*An experiment upgrades and changes nothing else*)
- [x] 1.11 An app can list every finding in report mode without failing its build (*An experiment tries the check before enforcing it*)

**The founder, reading the Figma check**

- [x] 1.12 The check still finds all 26 component files by itself (*Walk the mirrorable scope*)
- [x] 1.13 A component that says nothing about Figma fails, with both ways to settle it (*A new component lands unclassified*)
- [x] 1.14 A component left out of Figma on purpose has to be reconfirmed when its props change (*An excluded component changes shape*)
- [x] 1.15 Anything in Figma that no manifest declares is named (*The lock holds an undeclared component*)
- [x] 1.16 The totals match today's: 20 mirrored, 6 not, 26 in all (*Declared coverage matches the lock*)

## 2. Preview (Storybook)

- [x] 2.1 N/A for new stories: no component changes. Every existing story still passes, and Chromatic shows no component changed. The site's principles list gains one entry by itself, so expect changes on the landing-page stories that print principles

## 3. Implementation

Tests come first in every group, and each new check has a case that fails without it.

### 3A. Move the Figma manifests

- [x] 3.1 Save what today's 20 manifests and 6 exclusions contain, to compare against afterwards
- [x] 3.2 Add `components.config.mjs` and 26 `*.manifest.mjs` files beside their components, with today's Figma data copied in unchanged. Leave `usage` out until 3C
- [x] 3.3 Point every reader at the new files: `check-figma-manifest.mjs`, `generate-manifest-snapshot.mjs`, and `figma-gates`, `figma-mirror`, `manifest-axis-sources` and `text-decoration` in `scripts/lib/`, with their tests and error messages
- [x] 3.4 Fail a manifest that exists on disk but isn't listed, and a listed one that doesn't exist
- [x] 3.5 Delete `figma/components/` and `figma/components.config.mjs`. Update `docs/SYNC.md`, the `mvds-figma-component-sync` skill, comments in `figma/conventions.mjs`, and the one line in `openspec/specs/button-sizes/spec.md`
- [x] 3.6 Prove the data is deeply equal to 3.1, and that no current file still names the old paths

### 3B. The usage check

- [x] 3.7 Add `@babel/parser` as a devDependency
- [x] 3.8 `scripts/lib/component-usage.mjs`, imports: relative, `@/`, another alias, barrel, renamed import, renamed re-export, namespace and npm package. The same planted mistake goes red through each one, and a path that doesn't exist is unresolved
- [x] 3.9 Same file, rules: `inside`, `parts`, `props.disallow` and `props.allow`, each with a planted mistake and a correct case
- [x] 3.10 Same file, tracing: local wrappers, parts rendered alone, JSX kept in a variable, passed-on props, story `args`, and values with two possible answers. Anything else is unproven
- [x] 3.11 Fail when files import MVDS but the check finds no components in them. An app that imports none passes and says "0 uses"

### 3C. The rules

- [x] 3.12 Write the rules for 31 components and the reasons for the other 18, as listed in design D2, each rule with a reason and a fix
- [x] 3.13 Fail an exported component with neither, and a rule that names a component, part or prop that doesn't exist
- [x] 3.14 Test the `Grid` limits against the class list in `src/index.css`, so the two can't drift

### 3D. Turn it on in MVDS

- [x] 3.15 Add the `component-usage` principle and its check kind to `principles.config.mjs` and `principles.types.ts`. The manifest schema version goes from 1 to 2
- [x] 3.16 Run it from `check:principles`, for the whole repo and for one file, and print how many uses it checked. The edit hook picks it up from there
- [x] 3.17 Accept `mvds-allow component-usage — <reason>` only when it has a reason

### 3E. Ship it

- [x] 3.18 Build `component-usage.json` (usage rules and MVDS version, no Figma data) and the bundled `mvds-check` command into the package, with their entries in `package.json`
- [x] 3.19 `mvds-check`: findings fail by default and don't with `--report`. Crashes, unreadable rules and bad arguments fail in both
- [x] 3.20 Extend `verify:consumer`: a clean app reads the rules, finds no Figma data, catches a planted mistake, and passes the starter app as shipped
- [x] 3.21 Docs: one golden rule in `AGENTS.md`, how to use the check in `docs/CONSUMING.md`, and `docs/VERIFICATION.md`, `docs/VERSIONING.md` and `CHANGELOG.md`

## 4. QA

- [x] 4.1 `npm run build`, `check:contrast`, `check:principles`, `check:deps` (still 50 of 55), `check:figma` (still 20 and 6) and `check:release`, reading what each one says
- [x] 4.2 `npm test`: gate scripts, then every story in light and dark
- [x] 4.3 `npm run verify:consumer -- --local`
- [x] 4.4 Run the finished check over experiment-hub, read-only. Expect the 8 known mistakes in `svg-to-stitch` and nothing unproven. Sort anything else into real misuse, wrong rule or MVDS gap
- [x] 4.5 Plant a mistake in a scratch copy, confirm the edit hook and the full check both report it, and record the messages
- [x] 4.6 Measure how much the package grows and how long the check takes, against the design's 300 KB and under a second
- [ ] 4.7 Katy tries it: read one manifest (`card.manifest.mjs`), and the recorded messages from 4.5. Is the fix clear without opening anything else? *(Not answered before the merge. Any wording change goes in its own PR.)*
- [x] 4.8 Rename the PR to `feat(manifests): …`, complete its description, and mark it ready once checks are green. Katy approves the merge

### What 4.5 printed

A scratch file put a `CardDescription` outside any card and an `onClick` on a `Card`. The
edit hook and the full check printed the same thing:

```
src/components/site/planted.tsx:6  CardDescription  unproven
  Needs a Card around it. It's the supporting line of a card, not a text style.
  This can't be checked: Planted (src/components/site/planted.tsx:3) is exported but never used in the files checked.
  → Use <p className="text-small text-muted-foreground"> for small muted text. Write it so the answer is visible in the code, or add `mvds-allow component-usage — <reason>` to the line.

src/components/site/planted.tsx:7  Card  violation
  Can't take onClick. A card is a plain container, so a click on it can't be reached by keyboard.
  → Put a Button or a link inside the card.
```

The first is `unproven` because nothing uses the new component yet, so its parent isn't known.

## 5. After merge

- [x] 5.1 Archive this change
- [ ] 5.2 **Release, when Katy says go:** a minor version. It also ships long `xl` labels wrapping (#154)

**Not in this list:** turning the check on in experiment-hub, fixing the 8 mistakes there,
moving its 47 Buttons to `xl`, and a rule about Button height. Each needs its own go-ahead.
