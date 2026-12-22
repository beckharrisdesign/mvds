// The MVDS principle manifest — the base layer. Each record encodes one golden
// rule from AGENTS.md as DATA (id, severity, scope, a check spec, a fix hint) so
// the rules are machine-enforced, not just prose. This is the spine: a later
// context layer (company/experiment/product) overrides these per `resolveManifest`
// to vary which principles apply — principles that "theme like CSS".
//
// Round one is deliberately a small, high-value set. Detection is regex over
// source lines; correctness rests on TIGHT SCOPE (carving out vendored ui/, the
// layout primitives, and specimen stories) more than on clever patterns.

/** @typedef {import('./principles.types').PrincipleManifest} PrincipleManifest */

// Reusable scope globs.
const SRC = "src/**/*.{ts,tsx}"
// The starter app under examples/ is held to the same style rules as the system:
// it is the code a newcomer copies, so it must model the golden rules, not just
// describe them. (Story-coverage principles stay scoped to src/ — the starter is
// a consuming app, not DS surface, so it ships no stories.)
const EXAMPLES = "examples/**/*.{ts,tsx}"
const VENDORED_UI = "src/components/ui/**"
const LAYOUT = "src/components/layout/**"
const STORIES = "src/**/*.stories.tsx"
// The shadcn-SOURCED files in ui/, as a closed list (a record, not a sentence):
// `shadcn add` re-emits its own arbitrary values into these, so they sit outside
// no-fixed-content-dimensions. A component authored in ui/ against that rule
// (Table — openspec: add-table-component) is deliberately NOT listed, so the
// gate really runs on it; passing because excluded would be the fail-open shape.
const VENDORED_SHADCN =
  "src/components/ui/{badge,button,card,checkbox,input,label,radio-group,select,switch,textarea}.tsx"
// Stories that legitimately pin a canvas to show a case: foundation specimens,
// the layout family's shared story, and the site's own sections. Component
// stories (ui/, forms/, blocks/) are held to the rule like their components.
const SPECIMEN_STORIES = "src/{foundations,components/site,components/layout}/**/*.stories.tsx"

// --- provenance ----------------------------------------------------------------
// Every principle declares WHERE IT COMES FROM. Two kinds carry very different
// authority and the manifest must not blur them: a rule MVDS authored is the
// founder's call and can change when she changes her mind; a rule adopted from
// published work is answerable to that source, so it carries a URL a reader can
// go and check. `url` is mandatory on external sources for exactly that reason.
/** @type {import('./principles.types').PrincipleSource} */
const FOUNDER = {
  kind: "founder",
  name: "MVDS house rules",
  url: "https://github.com/beckharrisdesign/mvds/blob/main/AGENTS.md",
}

/** Jakob Nielsen's 10 usability heuristics (Nielsen Norman Group). */
const nng = (ref) => ({
  kind: "external",
  name: "Nielsen Norman Group",
  url: "https://www.nngroup.com/articles/ten-usability-heuristics/",
  ref,
})

// Guiding principles apply to design work, not to a file glob, so they carry an
// empty scope. The runner skips them; they exist here so the manifest is the
// WHOLE set of rules rather than only the regex-shaped ones.
const NO_FILES = { include: [], exclude: [] }

/** @type {PrincipleManifest} */
export const baseManifest = {
  // Schema version (the manifest's SHAPE) — not the version of these rules'
  // content, which rides the package SemVer. See docs/VERSIONING.md.
  version: 2,
  principles: [
    {
      id: "no-hardcoded-color",
      title: "Don’t drift from the color tokens",
      description: "No hardcoded color — use the token utilities.",
      rationale:
        "Color must flow through the token layer so it themes per context. AGENTS.md: never a generic Tailwind palette (text-slate-*), hex, or bg-white. The gray/primary/secondary ramps ARE tokens (src/index.css scales), so gray-* passes.",
      severity: "error",
      enabled: true,
      // Stories stay IN scope — a specimen must still source color from tokens.
      // Only vendored ui/ (deliberate oklch()/color-mix()) is carved out.
      scope: { include: [SRC, EXAMPLES], exclude: [VENDORED_UI] },
      check: {
        kind: "forbid-source",
        // hex; Tailwind palette color utilities with a numeric step; bg-white/black;
        // rgb()/hsl(). Semantic `neutral` (no numeric step) is NOT matched.
        // `gray-*` is NOT matched either — it is an MVDS token ramp (src/index.css
        // scales), not the generic Tailwind palette.
        pattern:
          /#[0-9a-fA-F]{3,8}\b|\b(?:text|bg|border|ring|fill|stroke)-(?:slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\bbg-(?:white|black)\b|\b(?:rgb|hsl)a?\(/,
      },
      fix: "Use bg-background / text-foreground / text-muted-foreground, the semantic status set (success / neutral / warning / destructive), gray-*, or a gradation step (primary-1…5 / secondary-1…5).",
      docs: "AGENTS.md (Golden rules — Color via tokens)",
      source: FOUNDER,
    },
    {
      id: "step-on-color-gradations",
      title: "Color modulation steps on the gradation scale",
      description:
        "Tints and shades of brand families come from gradation steps (primary-1…5 / secondary-1…5) — not ad-hoc alpha. Interaction states may derive from the variant's own rest token.",
      rationale:
        "Stepping between authored values is what makes UI read as done, organized, trustworthy — the same discipline as the 8-grid, applied to color. Founder (2026-08-21): “You should be stepping between values on the ramp by default… A brand could then define their own versions of it, but MVDS should be opinionated about it being there.” Steps carry role contracts (1–2 tint surfaces, 3 decorative, 4–5 text-safe) that check:contrast enforces; an ad-hoc /10 alpha carries no contract at all. INTERACTION STATES ARE A DIFFERENT JOB and are exempt: a gradation step is an absolute position, but nothing binds --primary/--secondary to a rung on their own ladder (the default brand seats them exactly on steps; terracotta lands between steps, at a different rung per mode, and inverts light/dark polarity for secondary). A hover pinned to a fixed step is therefore a brand-specific guess — it was one, and check:contrast caught it breaking terracotta's dark secondary at 2.78:1 (openspec: ui-de-alpha, 2026-08-25). State modulation must be RELATIVE to the variant's own rest token, which self-scales to every brand.",
      severity: "error",
      enabled: true,
      // Vendored ui/ is IN scope: the Phase-2 de-alpha change (openspec:
      // ui-de-alpha) removed Button's brand alpha, so the carve-out this record
      // shipped with is retired. Status tints (bg-success/10) are untouched —
      // the triad has no gradation scale and the pattern stays sanctioned.
      // Specimen stories stay in scope: a specimen must model the stepped
      // vocabulary too.
      scope: { include: [SRC, EXAMPLES], exclude: [] },
      check: {
        kind: "forbid-source",
        // brand-family utility with an alpha suffix (bg-primary/10, from-secondary/20 —
        // `-foreground/` variants don't match: the slash must follow the family name);
        // or color-mix() reaching into a brand base variable. The color-mix half
        // exempts STATE modulation — a mix sitting directly inside a state-variant
        // arbitrary value (hover:/focus:/focus-visible:/active:bg-[…]) — per the
        // rationale above. A brand mix anywhere else is still an error. The
        // optional `color:` is Tailwind's arbitrary-value type hint: not required
        // here (a bare color-mix compiles), but accepted so the rule holds either way.
        pattern:
          /\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:primary|secondary)\/\d+\b|(?<!(?:hover|focus|focus-visible|active):bg-\[(?:color:)?)color-mix\([^)]*var\(--(?:primary|secondary)\)[^)]*\)/,
      },
      fix: "Pick a gradation step by role: bg-primary-1/-2 for tint surfaces, -3 for decorative borders/gradients, text-primary-4/-5 for text. For a hover/active state, derive from the variant's rest token instead — color-mix(in oklch, var(--primary), var(--background) 20%). See the Foundations/Color specimen.",
      docs: "AGENTS.md (Golden rules — Color via tokens; Spacing — the 8 grid for the stepping idea)",
      source: FOUNDER,
    },
    {
      id: "step-on-type-ramp",
      title: "Typography size steps on the semantic ramp",
      description:
        "Type sizes come from the semantic ramp (text-display … text-caption) — never generic size utilities or arbitrary sizes.",
      rationale:
        "The prose golden rule (“never ad-hoc text-2xl font-bold”) becomes data. Each ramp step carries the whole spec (size + line-height + weight + tracking), so stepping keeps hierarchy consistent everywhere an agent or human sets type.",
      severity: "error",
      enabled: true,
      scope: { include: [SRC, EXAMPLES], exclude: [VENDORED_UI] },
      check: {
        kind: "forbid-source",
        // Tailwind's generic size steps and arbitrary lengths. The semantic ramp
        // (text-display/h1..h4/body-lg/body/small/caption) does not match.
        pattern: /\btext-(?:xs|sm|base|lg|xl|[2-9]xl)\b|\btext-\[[0-9.]+(?:px|rem|em)\]/,
      },
      fix: "Use a semantic ramp step: text-display, text-h1…text-h4, text-body-lg, text-body, text-small, or text-caption.",
      docs: "AGENTS.md (Golden rules — Type via the semantic ramp)",
      source: FOUNDER,
    },
    {
      id: "no-margin-spacing",
      title: "Space siblings with gap, not margins",
      description: "No margins for spacing — space siblings via the parent primitive's gap.",
      rationale:
        "Spacing is one number in one place (the parent's gap). AGENTS.md: the only sanctioned margin is mx-auto to center a Container.",
      severity: "error",
      enabled: true,
      scope: { include: [SRC, EXAMPLES], exclude: [VENDORED_UI, STORIES] },
      check: {
        kind: "forbid-classname",
        // m / mt / mr / mb / ml / mx / my followed by a VALUE (digit, px, or [arb]),
        // with optional responsive/state prefixes and optional negative. Requiring a
        // value char after the dash avoids "max-w", "transform", "from-", "item".
        pattern: /(?<![\w-])(?:[a-z0-9]+:)*-?m[trblxy]?-(?:auto|px\b|\d+(?:\.\d+)?|\[[^\]]+\])\b/,
        allow: ["mx-auto"],
      },
      fix: "Remove the margin; wrap siblings in <Stack gap> / <Inline gap> / <Grid gap>. To center a Container, mx-auto is allowed.",
      docs: "AGENTS.md (Golden rules — Gap is the ONLY way to space siblings)",
      source: FOUNDER,
    },
    {
      id: "no-raw-flex-grid",
      title: "Layout only via Stack / Inline / Grid",
      description: "No raw flex/grid layout utilities outside the layout primitives.",
      rationale:
        "Layout is owned by Stack/Inline/Grid. AGENTS.md: never raw flex/grid utilities for layout.",
      severity: "error",
      enabled: true,
      // Widest carve-out: vendored ui/, the primitives themselves, and specimen stories
      // are all legitimate flex/grid containers.
      scope: { include: [SRC, EXAMPLES], exclude: [VENDORED_UI, LAYOUT, STORIES] },
      check: {
        kind: "forbid-classname",
        // `flex`/`grid` as a DISPLAY utility only. Lookbehind excludes inline-flex/
        // inline-grid; lookahead excludes flex-col/flex-wrap/grid-cols/grid-rows.
        pattern: /(?<![\w-])(?:[a-z0-9]+:)*(?:flex|grid)(?![\w-])/,
      },
      fix: "Use a layout primitive: <Stack>/<Inline> (flex) or <Grid> (grid) from src/components/layout.",
      docs: "AGENTS.md (Golden rules — Never raw flex/grid utilities for layout)",
      source: FOUNDER,
    },

    // --- Sizing: content decides, not a constant ---------------------------------
    // Founder-added 2026-10-15, after hardcoded table column widths broke a
    // parallel build. The mechanised half is deliberately narrow (an absolute px
    // literal in a size utility, or React's bare-number style shorthand, which
    // also means px); the judgment half is `scale-to-the-data` below, because
    // "this will have more rows than you think" is not a regex.
    {
      id: "no-fixed-content-dimensions",
      title: "Let content size itself",
      description:
        "No absolute pixel dimension on an axis that content flows along — column widths, cell widths, row heights. Constrain with a max, a token, or a content-relative unit instead.",
      rationale:
        "A pixel width is a guess about content you have not seen yet, and it is the guess that breaks first: a table column pinned at 180px clips the one customer name that is longer than the sample data, and a row pinned in px clips the moment copy wraps to two lines. Founder (2026-10-15), after hardcoded column widths tripped up a parallel build. The fix is almost always to say what you actually mean — a MAXIMUM (max-w-[60ch]), a RATIO (the Grid's columns), or a TOKEN (w-[var(--chrome-left-width)]) — all of which stay true when the content changes. Note what this does NOT forbid: control metrics on the 8-grid (h-8), icon glyph sizes (size-4), border-radius (a dimension, exempt), max-widths in rem/ch, and anything bound to a token. Hairlines are allow-listed below: a 1-2px rule is a stroke, not a size.",
      severity: "error",
      enabled: true,
      // The shadcn-sourced ui/ files are out by name (shadcn re-adds its own
      // arbitrary values on every `add`) — not the whole directory, so a
      // component authored there against this rule is actually checked. The
      // layout primitives are out (Container's max-width ladder and Chrome's
      // token-bound dimensions ARE the sanctioned way to do this), and the
      // specimen stories are out for the same reason — a specimen legitimately
      // pins its canvas to show a narrow case. Component stories stay in. The
      // judgment half still covers all of them.
      scope: { include: [SRC, EXAMPLES], exclude: [VENDORED_SHADCN, LAYOUT, SPECIMEN_STORIES] },
      check: {
        kind: "forbid-classname",
        pattern: new RegExp(
          [
            // w-[180px] · min-h-[48px] · max-w-[320px] · basis-[200px] · size-[24px],
            // with any variant prefix (dark:, md:, hover:).
            String.raw`(?<![\w-])(?:[a-z0-9.-]+:)*(?:min-|max-)?(?:w|h|size|basis)-\[-?\d+(?:\.\d+)?px\]`,
            // The same thing as an inline style. A BARE NUMBER is the trap:
            // React reads `width: 180` as 180px, so it looks unitless and is not.
            String.raw`\b(?:width|height|minWidth|maxWidth|minHeight|maxHeight|flexBasis)\s*:\s*(?:-?\d+(?:\.\d+)?\s*[,}]|["'\x60]-?\d+(?:\.\d+)?px["'\x60])`,
          ].join("|")
        ),
        // A 1-2px rule is a stroke, not a content dimension.
        allow: ["w-[1px]", "h-[1px]", "w-[2px]", "h-[2px]"],
      },
      fix: "Say what you mean instead of a pixel: a max (max-w-[60ch] for a measure), a ratio (<Grid cols>/<GridItem span>), a token (w-[var(--chrome-left-width)]), an intrinsic keyword (w-full / w-fit / min-w-0 + truncate), or an on-grid control metric (h-8). For a table, let the columns size to content and cap the long one.",
      docs: "AGENTS.md (Golden rules — Let content size itself)",
      source: FOUNDER,
    },
    {
      id: "component-usage",
      title: "Use each component the way its manifest says",
      description:
        "Every MVDS component follows the usage rules in its manifest: what it sits inside, what it needs inside it, and which props and values it takes.",
      rationale:
        "Types can say a CardTitle is a component; they can't say it belongs in a Card, or that a clickable Badge can't be reached by keyboard. Those rules used to live in people's heads and in review comments, so they were learned by getting them wrong. Each manifest writes them down beside the component with the reason and the fix, and every exported component has rules or says why it needs none. A use the check can't follow fails too, as unproven or unresolved, because passing it would make a green result mean less than it says.",
      severity: "error",
      enabled: true,
      scope: { include: [SRC, EXAMPLES], exclude: [] },
      check: { kind: "component-usage" },
      fix: "Follow the fix printed with each use. The rules are in the *.manifest.mjs beside the component. A real exception goes on the line where the tag opens: mvds-allow component-usage — <reason>.",
      docs: "AGENTS.md (Golden rules — Use each component the way its manifest says)",
      source: FOUNDER,
    },
    {
      id: "story-coverage-ui",
      title: "Every UI component has a story",
      description: "Every UI component has a co-located *.stories.tsx.",
      rationale:
        "Storybook is the verification gate. AGENTS.md: one story file per UI component.",
      severity: "error",
      enabled: true,
      scope: {
        include: ["src/components/ui/**/*.tsx"],
        exclude: [STORIES],
      },
      check: {
        kind: "require-sibling-file",
        companion: (f) => f.replace(/\.tsx$/, ".stories.tsx"),
      },
      fix: "Add a co-located *.stories.tsx enumerating every variant/state in light + dark.",
      docs: "AGENTS.md (Storybook — first-class verification surface)",
      source: FOUNDER,
    },
    {
      id: "story-coverage-site",
      title: "Every site section has a story",
      description: "Every site section component has a co-located *.stories.tsx.",
      rationale:
        "Storybook is the verification gate for site/ sections (the landing-page surface) exactly as for ui/ components.",
      severity: "error",
      enabled: true,
      scope: {
        include: ["src/components/site/**/*.tsx"],
        exclude: [STORIES],
      },
      check: {
        kind: "require-sibling-file",
        companion: (f) => f.replace(/\.tsx$/, ".stories.tsx"),
      },
      fix: "Add a co-located *.stories.tsx exercising the section in light + dark.",
      docs: "AGENTS.md (Storybook — first-class verification surface)",
      source: FOUNDER,
    },
    {
      id: "story-coverage-layout",
      title: "Layout family covered in one story",
      description: "Every layout primitive is covered by the shared layout story.",
      rationale:
        "AGENTS.md: a cohesive primitive family may share one story (layout.stories.tsx) rather than one per file.",
      severity: "error",
      enabled: true,
      scope: {
        include: ["src/components/layout/**/*.tsx"],
        exclude: [STORIES],
      },
      check: {
        kind: "require-sibling-file",
        // The whole family is satisfied by the single shared story.
        companion: () => "src/components/layout/layout.stories.tsx",
      },
      fix: "Cover the primitive in src/components/layout/layout.stories.tsx (the shared family story).",
      docs: "AGENTS.md (Storybook — a cohesive primitive family may share one story)",
      source: FOUNDER,
    },
    {
      id: "story-coverage-blocks",
      title: "Blocks family covered in one story",
      description: "Every content block primitive is covered by the shared blocks story.",
      rationale:
        "AGENTS.md: a cohesive primitive family may share one story (blocks.stories.tsx) rather than one per file.",
      severity: "error",
      enabled: true,
      scope: {
        include: ["src/components/blocks/**/*.tsx"],
        exclude: [STORIES],
      },
      check: {
        kind: "require-sibling-file",
        companion: () => "src/components/blocks/blocks.stories.tsx",
      },
      fix: "Cover the primitive in src/components/blocks/blocks.stories.tsx (the shared family story).",
      docs: "AGENTS.md (Storybook — a cohesive primitive family may share one story)",
      source: FOUNDER,
    },

    // --- Guiding principles ------------------------------------------------------
    // Adopted from published usability work rather than invented here — all ten of
    // Nielsen's heuristics, in heuristic order. They are NOT machine-checkable, and
    // pretending otherwise would be the failure mode this manifest exists to avoid —
    // so each states the judgment it asks for and links its source.
    //
    // Each record is read by TWO consumers (openspec: adding-eval-gate):
    //   `description`/`rationale` — the system-design reading: MVDS's own words
    //       about how the heuristic applies to a design system. Rendered.
    //   `evalLens` — the surface-evaluation reading: how the mvds-default
    //       discovery eval (0.5/1.5) judges a rendered surface against the
    //       heuristic in its original published sense. Rubric membership IS the
    //       presence of this field. Deliberately not rendered in any UI.
    {
      id: "visibility-of-system-status",
      title: "Show real status, don’t claim it in prose",
      description:
        "The system tells you what it knows about itself, in time to matter.",
      rationale:
        "The reason this landing page reports gate results and sync state rather than claiming quality in prose. A drifted mirror or a failing check should be legible at a glance and distinguishable from the expected state — which is why the status triad separates 'trailing by design' from 'genuinely disagrees'.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Does the surface show its current state — loading, syncing, failing, stale — in time for the user to act, without claiming status in prose?",
      fix: "Surface real state from a generated source. Never hand-write a status that could go stale without anything failing.",
      docs: "AGENTS.md (Storybook — first-class verification surface)",
      source: nng("Heuristic 1: Visibility of system status"),
    },
    {
      id: "match-system-and-real-world",
      title: "Speak the user’s world",
      description:
        "The surface speaks the reader's language — words, flows, and objects match how the work actually happens.",
      rationale:
        "Why primitive props take pixels and tokens speak roles — the system's names mirror the designer's intent, not the implementation's units.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Do the words, objects, and flows on the surface match the user's domain language and expectations, rather than internal or implementation terms?",
      fix: "Name things for the reader's job, not the implementation. If a prop, label, or token needs translating before use, rename it.",
      docs: "AGENTS.md (Golden rules — Type via the semantic ramp)",
      source: nng("Heuristic 2: Match between system and the real world"),
    },
    {
      id: "user-control-and-freedom",
      title: "Every path has an exit",
      description:
        "No dead ends: actions can be undone, escaped, or backed out of without penalty.",
      rationale:
        "Why suppressions are explicit and visible (mvds-allow), and why pre-1.0 removals are clean breaks — no state you cannot see your way out of.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Can the user undo, cancel, or back out of any action on this surface without penalty or dead ends?",
      fix: "Provide the way out: make suppressions visible (mvds-allow), removals clean, and every state escapable.",
      docs: "AGENTS.md (Pre-1.0: breaking changes are fine)",
      source: nng("Heuristic 3: User control and freedom"),
    },
    {
      id: "consistency-and-standards",
      title: "One concept, one expression",
      description:
        "One concept, one expression — a thing that behaves the same should look the same everywhere.",
      rationale:
        "This is the whole argument for a token layer and a fixed variant set. Every ad-hoc value is a second dialect a reader has to learn, and an agent has to guess between. The mechanical half is enforced (no-hardcoded-color, no-raw-flex-grid); the judgment half is deciding when a genuinely new case deserves a new variant instead of a one-off.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Do identical concepts look and behave identically across the surface — same words, same placement, same interaction patterns?",
      fix: "Before adding a variant or a bespoke style, find the existing expression of the same idea and reuse it. If none fits, add it to the system rather than to the screen.",
      docs: "AGENTS.md (Golden rules)",
      source: nng("Heuristic 4: Consistency and standards"),
    },
    {
      id: "error-prevention",
      title: "Make the wrong thing hard to type",
      description:
        "Make the wrong thing impossible to express, rather than catching it later.",
      rationale:
        "Why primitive props are typed to the 8-grid: gap={12} is a compile error, not a review comment. Prevention beats detection beats documentation, in that order — the principles gate and the edit-guard hook exist for the cases the type system cannot reach.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Does the surface make error states hard to reach — constraints, confirmations, disabled invalid actions — rather than reporting errors after the fact?",
      fix: "Prefer a narrowed type or a constrained prop over a lint rule; prefer a lint rule over a line in the docs.",
      docs: "AGENTS.md (Spacing — the 8 grid)",
      source: nng("Heuristic 5: Error prevention"),
    },
    {
      id: "recognition-rather-than-recall",
      title: "Names that mean what they say",
      description:
        "Names should say what they mean, so nobody has to hold a mapping in their head.",
      rationale:
        "Why the type ramp is semantic (text-h1, not text-2xl font-bold) and why primitive props take pixels (gap={16}, not gap-4 meaning 16px). A name that must be translated before use is a name that will be used wrongly — by a person at 5pm, and by an agent every time.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Are options, actions, and context visible when needed, so the user recognizes rather than recalls?",
      fix: "Name for the intent, not the implementation. If a value needs a comment to explain what it maps to, the name is wrong.",
      docs: "AGENTS.md (Golden rules — Type via the semantic ramp)",
      source: nng("Heuristic 6: Recognition rather than recall"),
    },
    {
      id: "flexibility-and-efficiency-of-use",
      title: "Fast for experts, obvious for first-timers",
      description:
        "Accelerators exist for the practiced hand without hiding the plain path.",
      rationale:
        "Why the primitives are few and composable: the expert path and the beginner path are the same path, just faster.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Are there accelerators — shortcuts, defaults, bulk paths — for frequent actions, discoverable without burying the novice path?",
      fix: "Add the accelerator beside the plain path, never instead of it — one vocabulary, two speeds.",
      docs: "AGENTS.md (Layout primitives)",
      source: nng("Heuristic 7: Flexibility and efficiency of use"),
    },
    {
      id: "aesthetic-and-minimalist-design",
      title: "Cut surface that doesn’t earn its place",
      description:
        "Every element competes for attention with every other one — so carry no surface you cannot justify.",
      rationale:
        "Why the component set is deliberately tiny and why pre-1.0 MVDS deletes rather than deprecates. Unused variants are not free: they dilute the signal of the ones that matter and enlarge the space an agent chooses from.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Does every element on the surface earn its place — no decoration or copy competing with the information the user came for?",
      fix: "Cut it. If a variant, prop, or export is not earning its place, remove it outright — there are no external consumers to protect yet.",
      docs: "AGENTS.md (Pre-1.0: breaking changes are fine)",
      source: nng("Heuristic 8: Aesthetic and minimalist design"),
    },
    {
      id: "error-recovery",
      title: "Errors say what to do next",
      description:
        "An error names the problem in plain language and carries its own fix.",
      rationale:
        "Why every manifest record carries a fix: line — the gate that fails you also tells you the way out.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "When something goes wrong, does the surface state the problem in plain language and offer a constructive next step?",
      fix: "When you author a failure message, include the fix — a gate that only says no is half a gate.",
      docs: "AGENTS.md (Before you call a change done)",
      source: nng("Heuristic 9: Help users recognize, diagnose, and recover from errors"),
    },
    {
      id: "help-and-documentation",
      title: "Help lives where the work happens",
      description:
        "Guidance is co-located with the task — searchable, concrete, and short.",
      rationale:
        "Why stories are co-located and autodocs generated — documentation that lives beside the code it documents cannot drift far.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Is help available in context — concrete, task-focused, and short — where the user is doing the work?",
      fix: "Put the guidance where the work happens: co-located stories, autodocs, and comments that state constraints.",
      docs: "AGENTS.md (Storybook — first-class verification surface)",
      source: nng("Heuristic 10: Help and documentation"),
    },

    // --- Typography craft --------------------------------------------------------
    // Founder-added 2026-08-26, mid design review of motion-muse-signup-flow —
    // the first rubric addition after the ten adopted heuristics, and the live
    // proof that a founder-added rubric item applies on the next eval
    // (openspec: adding-eval-gate, outcome 1.9).
    {
      id: "no-runts",
      title: "No runt stands alone",
      description:
        "Break lines so no single word or short phrase is stranded on its own — no runts, and no widowed or orphaned lines at a break.",
      rationale:
        "A runt (a lone word or short phrase on its own line — the classic case is a headline breaking right after a period), a widow (a paragraph's last line alone at the top of a break), and an orphan (its first line alone at the bottom) all snap the reading rhythm and make finished work read as unconsidered. Headlines are the loudest offenders: display sizes make a dangling word impossible to unsee.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Does any heading or paragraph on the surface strand a single word or short phrase on its own line (runt), or leave a lone first or last line at a break (widow/orphan)?",
      fix: "Rebreak the line: shorten or rewrite the copy, set a deliberate break, or use balanced wrapping (text-wrap: balance on headings, text-wrap: pretty on body) so no word stands alone.",
      docs: "AGENTS.md (Type via the semantic ramp)",
      source: FOUNDER,
    },

    {
      id: "scale-to-the-data",
      title: "Design for n, not for the mock",
      description:
        "Any surface that renders a collection must hold up at 0, 1 and far more rows / columns / fields than the design showed — and with one value longer than every sample.",
      rationale:
        "The mock has four tidy rows; production has none, or nine thousand, or one row whose title runs to 200 characters. Founder (2026-10-15): account for dynamic content that will have more rows or columns or fields than you think. Every state is a design decision someone has to make, and if the build does not make it the data will: empty (say what is missing and how to add it, never a blank panel), one (no layout that only reads as deliberate in multiples), many (scroll or paginate on purpose, and keep the header reachable), long (wrap, or truncate with the full value still available), and WIDE — a column or field added later must not require re-deciding the layout. This is the judgment half of `no-fixed-content-dimensions`: a px width is how the wide and long cases usually break, but the empty and single cases are not detectable by any regex.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "For each collection on the surface: what does it look like at 0 rows, at 1, at 50, with the longest plausible value in its narrowest cell, and with one more column or field than the design shows? Is each of those a decision that was made, or just what happened?",
      fix: "Design the empty, single, many, long and wide cases explicitly. Size from content (see no-fixed-content-dimensions), cap the long cell with a max and keep the full value reachable, and let the column set come from the data rather than a fixed layout.",
      docs: "AGENTS.md (Golden rules — Let content size itself)",
      source: FOUNDER,
    },

    // --- Encoding intent: the two rules behind this repo's fail-open defects ------
    // Added 2026-10-15 alongside the M0-M6 / R1-R2 gates (#128). Those gates
    // mechanise these two rules for the Figma mapping and the manifest snapshot
    // specifically; the records exist so the RULE is stated once, for every place
    // an agent writes a contract or an output that no gate happens to cover.
    {
      id: "declarations-must-resolve",
      title: "A declaration has to resolve to something",
      description:
        "Anything written down as a contract — a mapping, a token name, a reference, a stamp — must be resolvable by code against the thing it names, not merely readable by a person.",
      rationale:
        "MVDS exists so that intent is ENCODED. A declaration nothing resolves is the opposite: it reads as encoded intent and is actually a sentence. figma/conventions.mjs said `z-{level} → Sizing/z-{level}`; the code tokens had been renamed `--z-index-*` months earlier, no code read the sentence, and every gate stayed green (#124). The same shape produced a font-binding contract naming one variable where Figma carried two (#125) and a variant-order claim the Figma Plugin API cannot satisfy (#126). The test is not “is this true?” but “what would fail if it stopped being true?” — if the answer is nothing, it is prose wearing a contract's clothes. So a finite mapping is a record the gate expands, and an uncertainty is recorded as an open question rather than asserted.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "Take each declaration this change adds — a mapping, a name, a reference, a provenance stamp. What code resolves it, and what fails if it stops being true? If nothing does, is it written as a rule over an open set on purpose, or is it an unchecked claim?",
      fix: "Make it a record with a resolvable source and target and let a gate expand it (figma/conventions.mjs — RULES vs. MAPPINGS). If the member list is genuinely open, say so in the record. If you cannot verify one side, record the open question instead of asserting the answer.",
      docs: "AGENTS.md (A gate must be able to fail — rule 1)",
      source: FOUNDER,
    },
    {
      id: "outputs-need-readers",
      title: "Don't emit what nothing reads",
      description:
        "A field, prop, export or variant must have a consumer, or a written reason it is produced anyway. An unread output is not free — it is a claim about the system that no longer has to be true.",
      rationale:
        "`commitsBehind` was computed by the snapshot generator, declared in the types, and read by nobody — for months, through a passing build, because an unread field typechecks perfectly. Worse, it then became something to reason FROM: twice during the 2026-10-13 Figma syncs a re-stamp was justified by what “the landing page's commitsBehind” would show, about a field the page has never rendered (#127). That is the real cost — dead output quietly becomes evidence. Pre-1.0 the answer is usually to delete it (AGENTS.md: never keep a deprecated alias for compatibility); where it is produced for a reader that is not the page — a human reading a diff, an agent reading the artifact — that reason gets written down as a record, not assumed.",
      severity: "error",
      enabled: true,
      scope: NO_FILES,
      check: { kind: "guiding" },
      evalLens:
        "For each field, prop, export or variant this change adds or keeps: who reads it? Name the file. If nobody does, is there a written reason it is emitted anyway, or should it be deleted?",
      fix: "Give it a reader, delete it outright (pre-1.0 — no compatibility shims), or declare it with its reason in the relevant three-state census (EMITTED_BUT_UNREAD in scripts/lib/snapshot-readers.mjs, notMirrored in the Figma configs).",
      docs: "AGENTS.md (A gate must be able to fail — rule 2)",
      source: FOUNDER,
    },
  ],
}

export default baseManifest
