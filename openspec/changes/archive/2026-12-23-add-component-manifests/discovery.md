# add-component-manifests — discovery

## As-is (0.0)

| Item | Value |
| --- | --- |
| Storybook story (eval target) | **N/A — no surface.** No component or page is redesigned |
| Figma `0.0 As is` page | **N/A — no surface.** No Figma round (see the proposal) |
| Scope note | Manifest files, two gate scripts, the snapshot generator's imports, package exports, docs |

**N/A — no surface.** This change moves manifest data beside the components, adds usage
rules and a check, and ships them in the package. No component gains, loses or changes an
element, class, token or state.

**One thing does show up, as data.** The landing page and Storybook list the principles
from the manifest, so `component-usage` appears there as one more row:

| Where | Today | After |
| --- | --- | --- |
| Principles count | 24 (10 enforced, 14 by judgment) | 25 (11 enforced, 14 by judgment) |
| "Design principles" gate result | "77 files clear 10 enforced MVDS principles…" | Says 11 enforced; may also report uses checked |

The layouts that show it already take any number of rows, and every earlier principle
arrived the same way. I read that as within the N/A bar, but it's a judgment call: the
bar says "if the change renders anything a user sees, it is not API-only". If you'd rather
have those two surfaces evaluated, this stage runs the full 0.5 eval instead.

**Why not a short eval anyway.** The rubric is the 14 principles with an `evalLens`, all
questions about a surface. Nothing on a surface is being designed here, so the answers
would be the same before and after.

**What catches it if this is wrong:**

- Chromatic compares every story. The only expected differences are stories that list the
  live principles or gate results (the site stories, and Table's, which uses the live list
  as sample data). Any other difference means something moved that shouldn't have.
- `check:figma` must report the same 20 mirrored and 6 not mirrored.

If design turns up a real surface change, such as showing usage rules in Storybook, this
stage reopens and the full eval runs.

## Eval (0.5)

Empty, N/A path. Design's 1.5 Eval Delta has no baseline, so it's N/A too.

## Eval Summary (0.6)

Empty, N/A path. The approved proposal and specs are the input for design.

**Carried into design** (questions from the specs, not eval findings):

1. The usage rules for each component, from a read-only run against the six experiments
   that import MVDS components.
2. How the gate follows local wrappers, `asChild` and spread props, and where it stops and
   reports *unproven*.
3. How a consuming app gets the parser without a new runtime dependency.
4. How to move the 20 Figma manifests so nothing reads the old location afterward.
5. `principles-index.stories.tsx` asserts exactly 24 records, so it changes with the new
   principle.

## Status

Ready for founder review.
