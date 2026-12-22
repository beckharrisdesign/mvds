> # 🎨 REVIEW IN FIGMA
>
> ## 👉 [Open the proposed Button](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=2-226)
>
> Page: **`01.0 Propose: add-button-xl-size`**. Compare with [today's Button](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=2-178), page `0.0 As is`.

## Human anchor

> "no we're doing the bigger button first and then approving the design"

"The design" is `add-component-manifests` (#150), which waits for this change.

## Outcomes

- **Who:** agents and people building touch-friendly screens with MVDS, starting with
  `exec-function-assessment` and `pdf-metadata-viewer`.
- **Job:** ask for a button that's comfortable to tap by naming a size, instead of adding a
  height class to a smaller one.
- **Done when:**
  1. `<Button size="xl">` is 48px tall, and `<Button size="icon-xl">` is 48 by 48.
  2. Both work with every variant, with stories, and pass the accessibility checks in light
     and dark.
  3. It's released, so the experiments can use it.
- **Not doing:**
  - **No 44px size.** It's off the 8-grid, and 48 clears the same touch target.
  - **No change to existing sizes**, or to the default.
  - **No automatic resizing on touch screens.** `estate-sale-planner` does that in its own
    CSS and keeps it.
  - **No 56 or 64px size.** Each is used once in the hub.
  - **No bigger `Input` or `SelectTrigger` here** (see Decisions).
  - **No experiment migration.** That's a follow-up in experiment-hub after the release.
  - **No Figma Core sync** unless Katy asks.

## Why

**Two experiments keep making the same button by hand.** Button stops at 40px. In
experiment-hub `6e2d623`, 46 Buttons carry a height class:

| Height | Buttons | Where |
| --- | --- | --- |
| 44px | 33 | `pdf-metadata-viewer` |
| 48px | 11 | `exec-function-assessment` |
| 56px | 1 | `estate-sale-planner`, the round camera button |
| 64px | 1 | `exec-function-assessment` |

`svg-to-stitch` also sets a 44px minimum with inline styles, on its three zoom buttons and
its sew-order rows.

**A height class only fixes the height.** In `pdf-metadata-viewer` the padding and label
stay at the small size, so a 44px button looks cramped. A real size sets all three.

**48 covers both.** It's the next step on the grid after 24, 32 and 40. It's what
`exec-function-assessment` already uses, and it's above the 44px that
`pdf-metadata-viewer` wants.

## What changes

| | `lg` today | `xl` | `icon-xl` |
| --- | --- | --- | --- |
| Height | 40px | **48px** | **48px** |
| Side padding | 24px | **32px** | none (48px wide) |
| Icon-to-label gap | 8px | 8px | none |
| Label | 14px (`text-small`) | **16px (`text-body`)** | none |
| Icon | 16px | 16px | 16px |

- `src/components/ui/button.tsx`: the two sizes, and the comment that lists the heights.
- `src/components/ui/button.stories.tsx`: both sizes, including with an icon, disabled, and
  a long label at phone width.
- `figma/components/button.figma.mjs`: both options, because `check:figma` compares it with
  the code.
- `AGENTS.md` and `src/components/ui/CLAUDE.md`: heights become 24/32/40/48.
- `CHANGELOG.md`.

## Decisions for Katy

1. **Label size.** I recommend 16px. At 48px tall, a 14px label looks small. The cost is
   that `exec-function-assessment` labels grow from 14 to 16px when it moves over. Both are
   drawn in the Figma round.
2. **`Input` and `SelectTrigger`.** I recommend leaving them out. `Input` copies Button's
   sizes so the two line up side by side, and an `xl` Button would have no matching
   `Input`. The hub has 3 Inputs and 3 SelectTriggers raised to 44 or 48px, so it's a real
   follow-up, but it isn't the change you asked for.

## Capabilities

### New Capabilities

- `button-sizes`: Button's sizes as a contract, with `xl` and `icon-xl` at 48px.

### Modified Capabilities

- None. The `input` spec keeps its three sizes.

## Impact

- **Consumers:** additive. No existing button changes.
- **`pdf-metadata-viewer` on migration:** its buttons get 4px taller and wider, because
  padding grows from 8 or 16px to 32px. Tight rows need a look first.
- **Figma:** MVDS Core won't have the new sizes until a sync is requested. The design
  artifact confirms that `check:figma` passes in the meantime.
- **`add-component-manifests`:** moves the Button Figma manifest, so it picks up these two
  options when it lands second.
- **Dependencies:** none.
- **Release:** a minor version (`docs/VERSIONING.md`).

## Figma round

> Low-fidelity prototype, made with this proposal and before the eval.

| Item | Value |
| --- | --- |
| File | [add-button-xl-size](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te) |
| `0.0 As is` | [page `0:1`, frame `2:178`](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=2-178): today's six sizes, and how two experiments enlarge them |
| `01.0 Propose: add-button-xl-size` | [page `2:223`, frame `2:226`](https://www.figma.com/design/MNQ72wktTAAmaEdo51O6Te?node-id=2-226): both new sizes, the two label options, and the same two experiments |
| Library | MVDS Core is added to the file, per `get_libraries`. The plugin listing that `rules/figma.mdc` asks for came back empty, the same false negative recorded in `add-warning-token`. Colors, spacing and text use Core's variables and styles. The `xl` buttons are detached copies of `lg`, because Core has no `xl` |

Light mode only. The experiment panels are simplified, not copies of the real screens.

## Optional links

- Waiting on this: [#150](https://github.com/beckharrisdesign/mvds/pull/150)
- House rules: `AGENTS.md`
- Figma rules: `rules/figma.mdc`
