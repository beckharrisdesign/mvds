# Capability: contract-distribution

## Purpose

The published package carries MVDS's component contracts and the check that reads them, so
an app that installs MVDS, and any agent working in it, is held to the same rules as MVDS
itself, at the version it installed.

## Outcomes

- **Who:** agents and people building the Labs experiments, and any other app that
  installs MVDS.
- **Job:** read how a component may be used, and check an app's own code against it,
  without cloning MVDS.
- **Done when:** see the proposal, item 4.
- **Not doing:** changing experiment-hub (it adopts the check in its own change);
  per-experiment rule overrides; shipping the other MVDS principles.

## ADDED Requirements

### Requirement: An installed app can read the contracts and run the check

Installing MVDS is enough: the rules and the check come with it, and match the components
in that version.

**Fails until:** `npm run verify:consumer -- --local` installs the packed package into a
clean app, reads the contracts from it, catches a planted misuse imported from
`@beckharrisdesign/mvds`, and passes the starter app as shipped.

SHALL publish the contracts as JSON and a runnable check in the package, with no new entry
in `dependencies`.

#### Scenario: An agent in a consuming app looks up a component

- **WHEN** an agent working in an app that installs MVDS follows `docs/CONSUMING.md`
- **THEN** it finds the contracts in the installed package, each with its reason and fix,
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
unreadable contract file fails in both modes.

SHALL run only when the app calls it, and SHALL print the same findings in both modes.

#### Scenario: An experiment upgrades and changes nothing else

- **WHEN** an app moves to the MVDS version that ships contracts and doesn't call the
  check
- **THEN** its build behaves as before

#### Scenario: An experiment tries the check before enforcing it

- **WHEN** an app runs the check in report mode with misuse in its code
- **THEN** every finding is listed, including unresolved and unproven uses, and the run
  succeeds
