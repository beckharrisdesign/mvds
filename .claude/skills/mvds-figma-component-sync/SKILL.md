---
name: mvds-figma-component-sync
description: Push MVDS UI components from code into working Figma component sets in MVDS Core — variant axes mirroring the code API, auto-layout mirroring the component tree, every property bound to the right Figma variable or text style. Use ONLY when the user explicitly asks to sync/push components to Figma — never proactively, never per-commit.
---

# MVDS → Figma component sync

Code is the source of truth; Figma ("MVDS Core") is a one-way mirror, updated
**only on explicit request**. This skill encodes the repeatable procedure for the
COMPONENT half of the mirror (tokens are `mvds-figma-token-sync`). The goal is a
Figma component the founder can design with as the best available reflection of
code reality: same variant axes, same layer structure, every fill/spacing/text
property bound to the token variables — never baked-in values.

**Prerequisites (in order):**
1. Load the `figma-use` skill — mandatory before any `use_figma` call.
2. `npm run check:figma` must pass — the manifests are the spec; if they have
   drifted from code, STOP and fix the manifest first (never sync a stale spec).
3. Tokens must be current — components bind to `Tokens`/`Scales` variables and
   `Type/*` styles. Spot-check 2–3 variables (see `mvds-figma-token-sync`); run
   that skill first if drifted.
4. Typography must be recorded — `figma/figma.lock.json` needs its `typography`
   block and `npm run check:figma` must show **no typography warnings/errors**
   (T6/T7). If absent or drifted, run `mvds-figma-token-sync` first: text
   bindings below take style IDs from `lock.typography.textStyles`.

## Target & spec

- **fileKey:** `C20nU0mROzk3Zr0I9BELJF` ("MVDS Core"), page `Components`.
- **Spec:** `figmaManifests` in `components.config.mjs`: the `figma` section of each
  component's `*.manifest.mjs`. They declare structure + exceptions;
  every mechanical mapping rule (utility → variable/style, naming, states) is in
  `figma/conventions.mjs` — follow it exactly, don't invent conventions.
- **Node identity:** `figma/figma.lock.json` records componentSetIds + variant
  node IDs from previous runs. Identity is sacred — instances in the founder's
  experiment files point at these nodes.

## Review model: publish is the merge gate

Figma branching needs Org/Enterprise; on Pro the equivalent is the library
publish flow. The sync therefore:
1. updates component sets **in place** (instances downstream survive),
2. writes a **Sync Report** (see below) describing every change — **unless the
   run wrote nothing**, in which case there is no report and nothing to publish
   (step 5 has the reasoning),
3. **never publishes** — the founder reviews the report and clicks
   **Publish library** in Figma, pasting the report as the version description.
   Consuming files then accept the update per-file via Figma's standard
   library-update prompt. That click is the founder's merge approval — treat an
   unpublished sync as an open PR, not a landed change.

(If the team upgrades to Org/Enterprise: create a branch of MVDS Core in the UI,
run this same procedure against the branch, and the Sync Report becomes the
branch-review description. Nothing else changes.)

## Procedure

1. **Load `figma-use`**, run the prerequisite checks above.
2. **Inspect (read-only).** Read `figma/figma.lock.json`; for each component
   resolve `componentSetId` (`getNodeByIdAsync`). On miss (null/moved/renamed),
   search the `Components` page by name and **adopt** the existing node —
   including the originally generated Button/Card sets — repairing the lock.
   Never rebuild a set that can be adopted: rebuilding breaks every downstream
   instance. Dump each set's variant names, child structure, bound variables.
3. **Diff.** Compare manifest → Figma reality per component: missing variants,
   renamed property values, changed bindings, structural drift, removed options.
   Print the diff before writing anything — it is the Sync Report skeleton.
   Prefer **rename in place** over delete+recreate; deletions are last resort
   and must be called out loudly in the report.
4. **Write (chunked — ≤ ~12 nodes per `use_figma` call).**
   - **Probe first:** before fanning out, verify ONE binding of each kind on a
     single node (color paint, tint paint w/ opacity, padding, itemSpacing,
     width/height, cornerRadius, text style) and re-read it. Where the plugin
     API won't bind (some node/property combos), fall back to the raw value —
     the manifest encodes the number — and note it in the report.
   - **New set:** build one fully-bound base component, loop-clone it, apply
     `perOption` deltas, name each child `variant=…, size=…, state=…`, then
     `figma.combineAsVariants(nodes, page)`. Set the property order to match
     the manifest's axis order.
   - **Option order inside an axis is NOT yours to set — don't try.** The axis
     order above (which property comes first) is settable; the order of a
     VARIANT property's *values* is not. `componentPropertyDefinitions` is
     `readonly` and `editComponentProperty` takes no value order (it rejects
     `defaultValue` for VARIANT properties outright). It is also **not derived
     from child order** — verified 2026-10-13: Button's children sit in a
     scrambled canvas order while its reported `variantOptions` stays tidy. So
     reordering children to chase the picker would change which variant a
     designer gets when dragging the set from Assets and leave the picker
     unchanged: strictly worse. Figma's picker order is fixed when the options
     are created, and changing it afterwards is a founder action in the
     properties panel. Report the difference, never "fix" it. (Three axes sit
     this way today: Button `variant`, Button `size`, Input `size` — every
     option present and correctly named, sequence only.)
   - **Existing set:** `clone()` a sibling and `appendChild` for new variants;
     rename for renames; re-bind only what the diff flagged.
   - **Bindings:** colors via paint literals — `{ type: "SOLID", color:
     <lightModeValue>, boundVariables: { color: { type: "VARIABLE_ALIAS", id } } }`
     with the static color set to the variable's light-mode value, so the paint
     renders correctly even where live resolution lags. Tints bind the DERIVED
     `{token}-tint` variable (alpha-in-value per mode — see
     `figma/conventions.mjs`); NEVER paint-level opacity, which Figma drops when
     instances re-resolve modes (verified 2026-06-09). Spacing,
     size, and radius bind one field per `node.setBoundVariable` call —
     concretely: `paddingX` → `setBoundVariable("paddingLeft", space16)` and
     `setBoundVariable("paddingRight", space16)`; `gap` →
     `setBoundVariable("itemSpacing", space8)`; `height` →
     `setBoundVariable("height", space32)`; `cornerRadius` → one call per
     corner (`"topLeftRadius"`, `"topRightRadius"`, `"bottomLeftRadius"`,
     `"bottomRightRadius"`). Text styles via `setTextStyleIdAsync`
     using the IDs recorded in `lock.typography.textStyles`; first `await
     loadFontAsync` for **every** face in
     `conventions.typography.weightToFigmaStyle` (family
     `conventions.typography.fontFamily.figma` — style names from the map,
     never from memory: Inter has a space, `Semi Bold`). Manifest `fontWeight`
     overrides set `fontName` to the **mapped Figma style** (500 → `Medium`),
     never a numeric weight.
   - **Text decoration:** manifest `textDecoration: { line, offset }` →
     `textDecoration = line` and, when `offset` is a number,
     `textDecorationOffset = { unit: "PIXELS", value: offset }`. No declaration
     means `"NONE"`.
   - **Disabled state:** variant-frame `opacity = 0.5` — nothing else changes.
   - **Nested instances** (Card → Button): look up the donor variant via the
     lock (or the set's child by variant name) and `createInstance()` into the
     declared child slot.
5. **Sync Report.** **A run that wrote nothing to Figma gets NO report frame.**
   The frame exists so the founder can review it and paste it as the
   **Publish library** version description — with zero writes there is nothing
   to publish, and a frame implying otherwise invites a pointless publish and
   leaves a floater to manage. Record the verification in the lock's
   `componentSync` block instead (and say so in chat). Otherwise: a dated frame
   on a `Sync Reports` page in MVDS Core AND the same content as markdown in
   chat: repo commit SHA, per-component
   added/renamed/rebound/removed/raw-fallback lists. Tell the founder explicitly:
   review, then **Publish library** with this text as the version description.
   **One standalone frame per change — NEVER append to an existing report.** The
   founder copy-pastes a whole report as the publish description, so a report's
   content is frozen the moment it may have been published; follow-up work the
   same day gets its own frame with a sequence suffix (`Sync Report — YYYY-MM-DD
   · 2`). (Rule from founder feedback 2026-07-15, after an appended addendum
   landed inside an already-published report.)
   **Every report frame goes INSIDE the "Sync Reports" container** (auto-layout
   wrap frame, `syncReports.$container` in the lock — currently `316:9`), never
   loose on the page — inserted **newest-first**: `container.insertChild(0,
   reportFrame)` so the latest report is the first thing the founder sees. If
   the container has moved/renamed, adopt the page's wrap frame that holds the
   prior reports and repair the lock. (Founder feedback 2026-07-15 — the day's
   reports had been left as page-level floaters.)
6. **Validate.**
   - Re-read each set: variant count = product of non-skipped axis options
     (today: Button 72, Badge 6, Card 2); spot-check tricky bindings — the
     destructive/success tint variables, Button sm radius cap, Card Footer's
     nested instance. Validate dark mode on a temp frame of INSTANCES with
     `setExplicitVariableModeForCollection` (instances are where mode-resolution
     bugs like dropped paint opacity show up), then remove the temp frame.
   - `get_screenshot` of each set; compare against the matching Storybook story
     (`npm run storybook`) in **both modes** — switch the page/frame to the
     `Tokens` collection's Dark mode; correct dark rendering proves bindings,
     not baked colors.
7. **Record.** Read `textDecoration` back from every text node in each mirrored
   component and write the lock's `textDecoration` block from that reading, never
   from the manifest: `check:figma` D2/D3 compare the two. Update `figma/figma.lock.json` with every componentSetId +
   variant node ID, write the `componentSync` block (what the run compared, the
   result, and anything found-but-unfixable — the component counterpart to
   `tokenSync`, whose `checked` counts the COMPARISON, not the file's contents),
   and set the **top-level** `syncedAt`/`syncedFromCommit` — the stamp moves
   even when the run was a no-op, because the point of re-stamping is that the
   mirror is *verified* current at that commit; it also takes the generated
   stamp the **only** freshness signal there is: `commitsBehind` was deleted from
   the generator and the snapshot types, because it was rendered nowhere and could
   not be stated truthfully in a checked-in file (0 held only *at* the stamped
   commit, so every later commit put it above zero). Do not reintroduce it, and do
   not promise a durable zero. `check:figma`'s **S1–S6** hold this stamp to being
   true — shape, a `result` from a fixed vocabulary, zero unresolved mismatches, a
   real non-future date, a full 40-char SHA, and `componentSync.verifiedAt`
   agreeing with `syncedAt`. The landing page shows `syncedAt` (in
   `src/components/site/figma-mirror.tsx`), so expect the re-stamp to produce two
   Chromatic diffs for `FigmaMirror/Default` in light + dark —
   this skill is the only owner of that stamp, so it must name the commit whose
   components you just mirrored (`git rev-parse HEAD` of the revision you synced
   from), not merely today's HEAD. Commit it on a `chore/figma-lock-…` branch per
   the standard PR workflow (plus any manifest corrections the run surfaced).

## Out of scope

- **No Code Connect** — not used, not planned. Do not add or suggest it.
- Hover/focus/active states — code-only (see `figma/conventions.mjs`).
- Publishing the library — always the founder's click, never the agent's.
- The hand-built specimen boards and swatch frames — only touch if asked.
- Flow layout primitives (Stack/Inline/Grid/Container/Spacer) — they map to
  auto-layout settings, not components; don't mirror them as component sets.
  The SPATIAL primitives (Chrome/Section/Layer) are the exception — they are
  visual surfaces and ARE mirrored (founder decision 2026-07-15; Section pins
  its innerSize axis to xl to avoid the Button-scale variant explosion).
