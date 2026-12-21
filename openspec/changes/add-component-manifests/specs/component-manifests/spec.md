# Capability: component-manifests

## Purpose

Every MVDS component has one manifest beside it that says how the component may be used and
how it is mirrored in Figma. The usage rules hold in this repo and in any app that installs
MVDS, and the check fails whenever it can't tell whether a use is correct.

## Outcomes

- **Who:** agents and people building UI from MVDS, here and in the Labs experiments, and
  the founder reading a green gate as "the components are used as intended".
- **Job:** find everything about a component in one file, and learn about misuse while
  writing the code, with the reason and the fix.
- **Done when:** see the proposal, items 1 to 4 and 6.
- **Not doing:** changing any component; restating what TypeScript already enforces;
  changing experiment-hub, which adopts the check in its own change; shipping Figma data or
  the other principles to consumers.

## ADDED Requirements

### Requirement: Every component has one manifest that matches the code

Whoever adds or changes a component decides how it may be used at that moment, in one file
beside it, so no component is quietly left out and no rule describes something that's gone.

**Fails until:** all 26 component files have a `*.manifest.mjs` beside them,
`figma/components/` no longer exists, and `check:principles` reports a classified count
equal to the number of components exported from `src/index.ts` (49 on 2026-12-21).

SHALL give every exported component usage rules or a recorded reason for having none, and
SHALL fail any rule that names a missing component, part or prop.

#### Scenario: Someone exports a new component without usage rules

- **WHEN** a component is exported from `src/index.ts` and no manifest gives it usage rules
  or a reason for having none
- **THEN** the gate fails, names the component, and says both ways to settle it

#### Scenario: Someone renames a prop that a usage rule mentions

- **WHEN** a prop, part or component named in a usage rule no longer exists in the code
- **THEN** the gate fails and names the manifest and the stale name

### Requirement: Misuse fails with the reason and the fix

Someone who misuses a component finds out straight away, and the message is enough to
fix it without opening the manifest.

**Fails until:** a planted case for each rule type (`inside`, `parts`, `props.disallow`,
`props.allow`) is reported by both the full gate and the edit hook. The tests assert on
the message, not the exit code.

SHALL report file, line, component, reason and fix for every violation, at error
severity, in both the full scan and `--file` mode.

#### Scenario: An agent uses a card part with no card

- **WHEN** an agent saves a file that renders `CardDescription` outside any `Card`
- **THEN** the edit hook reports the file, the line, why the part needs a `Card`, and what
  to use instead for small muted text

#### Scenario: A real exception is recorded

- **WHEN** a line carries `mvds-allow component-usage — <reason>`
- **THEN** the gate accepts that use, and other violations in the file still fail

### Requirement: The gate never passes a use it couldn't check

A green result means every MVDS component was checked. If the gate can't trace a component
or can't prove the use correct, it says so and fails.

**Fails until:** the same planted misuse goes red through every import shape: relative
path, `@/` alias, another alias, barrel, renamed import, renamed re-export, namespace
import and the npm package. An import path that doesn't exist also goes red, and so does
a full scan that finds no MVDS components where it expected some.

SHALL fail unresolved and unproven uses under their own labels, distinct from violations,
and SHALL print how many uses it checked.

#### Scenario: A component arrives through an alias the gate doesn't know

- **WHEN** a file imports an MVDS component by a path the gate can't trace to a manifest
- **THEN** the gate fails as **unresolved** and names the import, rather than skipping it

#### Scenario: Correct code sits inside a local wrapper

- **WHEN** a story renders `RadioGroupItem` in a local `Option` component, and `Option` is
  used inside `RadioGroup`
- **THEN** the gate follows the wrapper and passes, with no exception needed

#### Scenario: The gate can't see where a wrapper is used

- **WHEN** a component with usage rules is rendered somewhere whose surroundings the gate
  can't follow
- **THEN** the gate fails as **unproven** and says what it couldn't determine and how to
  settle it

### Requirement: An installed app can read the usage rules and run the check

Installing MVDS is enough: the rules and the check come with it, and match the components
in that version.

**Fails until:** `npm run verify:consumer -- --local` installs the packed package into a
clean app, reads the usage rules from it, finds no Figma data in them, catches a planted
misuse imported from `@beckharrisdesign/mvds`, and passes the starter app as shipped.

SHALL publish the `usage` sections as JSON and a runnable check in the package, with no new
entry in `dependencies`.

#### Scenario: An agent in a consuming app looks up a component

- **WHEN** an agent working in an app that installs MVDS follows `docs/CONSUMING.md`
- **THEN** it finds the usage rules in the installed package, each with its reason and fix,
  without needing the MVDS repo

#### Scenario: A consuming app misuses a component

- **WHEN** the check runs in an app that renders `CardDescription` outside any `Card`,
  imported from the npm package
- **THEN** it reports the same reason and fix as MVDS's own gate

### Requirement: An app chooses when the check starts blocking

Upgrading MVDS never turns an app's build red by itself. The app sees its findings first,
then decides to enforce them.

**Fails until:** the check has a report mode that prints every finding and exits
successfully, and a blocking mode that fails on the same findings. A crash or an
unreadable rules file fails in both modes.

SHALL run only when the app calls it, and SHALL print the same findings in both modes.

#### Scenario: An experiment upgrades and changes nothing else

- **WHEN** an app moves to the MVDS version that ships usage rules and doesn't call the
  check
- **THEN** its build behaves as before

#### Scenario: An experiment tries the check before enforcing it

- **WHEN** an app runs the check in report mode with misuse in its code
- **THEN** every finding is listed, including unresolved and unproven uses, and the run
  succeeds
