# Capability: component-contracts

## Purpose

Every component MVDS exports declares how it may be used: which props are allowed, which
parts it needs, and what it must sit inside. `npm run check:principles` holds every use
to that declaration, and fails whenever it can't tell.

## Outcomes

- **Who:** agents and people building UI in this repo, and the founder reading a green
  gate as "the components are used as intended".
- **Job:** learn that a component is being misused while writing the code, with the
  reason and the fix.
- **Done when:** see the proposal, items 1 to 3.
- **Not doing:** changing any component; restating what TypeScript already enforces; a
  Storybook or landing-page view of contracts.

## ADDED Requirements

### Requirement: Every public component has a contract that matches the code

Whoever adds or changes a component decides how it may be used at that moment, so no
component is quietly left out and no contract describes something that's gone.

**Fails until:** `check:principles` reports a classified count equal to the number of
components exported from `src/index.ts` (49 on 2026-12-21). Removing one contract, or
renaming a prop that a contract names, turns the gate red.

SHALL classify every exported component as contracted or exempt with a reason, and SHALL
fail any contract naming a component, part or prop that doesn't exist.

#### Scenario: Someone exports a new component without a contract

- **WHEN** a component is exported from `src/index.ts` with no contract and no recorded
  exemption
- **THEN** the gate fails, names the component, and says both ways to settle it: write a
  contract, or record why it doesn't need one

#### Scenario: Someone renames a prop that a contract mentions

- **WHEN** a prop, part or component named in a contract no longer exists in the code
- **THEN** the gate fails and names the contract file and the stale name

### Requirement: Misuse fails with the reason and the fix

Someone who misuses a component finds out straight away, and the message is enough to
fix it without opening the contract.

**Fails until:** a planted case for each rule type (`inside`, `parts`, `props.disallow`,
`props.allow`) is reported by both the full gate and the edit hook. The tests assert on
the message, not the exit code.

SHALL report file, line, component, reason and fix for every violation, at error
severity, in both the full scan and `--file` mode.

#### Scenario: An agent uses a card part with no card

- **WHEN** an agent saves a file that renders `CardDescription` outside any `Card`
- **THEN** the edit hook stops it with the file, the line, why the part needs a `Card`,
  and what to use instead for small muted text

#### Scenario: A real exception is recorded

- **WHEN** a line carries `mvds-allow component-contracts — <reason>`
- **THEN** the gate accepts that use, and other violations in the file still fail

### Requirement: The gate never passes a use it couldn't check

A green result means every MVDS component was checked. If the gate can't trace a component
or can't prove the use correct, it says so and fails.

**Fails until:** the same planted misuse goes red through every import shape: relative
path, `@/` alias, another alias, barrel, renamed import, renamed re-export, namespace
import and the npm package. An import path that doesn't exist also goes red, and so does
a full scan that finds no MVDS components.

SHALL fail unresolved and unproven uses under their own labels, distinct from violations,
and SHALL print how many uses it checked.

#### Scenario: A component arrives through an alias the gate doesn't know

- **WHEN** a file imports an MVDS component by a path the gate can't trace to a contract
  or an exemption
- **THEN** the gate fails as **unresolved** and names the import, rather than skipping it

#### Scenario: Correct code sits inside a local wrapper

- **WHEN** a story renders `RadioGroupItem` in a local `Option` component, and `Option` is
  used inside `RadioGroup`
- **THEN** the gate follows the wrapper and passes, with no exception needed

#### Scenario: The gate can't see where a wrapper is used

- **WHEN** a contracted part is rendered in a component whose surroundings the gate can't
  follow
- **THEN** the gate fails as **unproven** and says what it couldn't determine and how to
  settle it
