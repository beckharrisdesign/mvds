// Index of the component manifests: everything MVDS declares about one component,
// in one file beside it (`button.tsx` → `button.manifest.mjs`). One import for
// every reader, the same single-entry pattern as principles.config.mjs.
//
// Each manifest has a `figma` section: how the component is mirrored in Figma, or
// `{ mirrored: false, reason, props }` when it deliberately isn't. `npm run
// check:figma` holds its axis options exactly equal to the code (cva /
// prop-union), so the mirror can't silently fall behind the source of truth.
//
// Enrollment is NOT optional. `mirrorScope` below is the census: the guard walks
// it, and every component file must be listed here with a `figma` section. A
// manifest on disk that isn't listed fails too. That is how Input and Dropzone
// once shipped to code AND to Figma while the gate still reported 17.

// UI
import button from "./src/components/ui/button.manifest.mjs"
import badge from "./src/components/ui/badge.manifest.mjs"
import card from "./src/components/ui/card.manifest.mjs"
import checkbox from "./src/components/ui/checkbox.manifest.mjs"
import input from "./src/components/ui/input.manifest.mjs"
import label from "./src/components/ui/label.manifest.mjs"
import radioGroup from "./src/components/ui/radio-group.manifest.mjs"
import select from "./src/components/ui/select.manifest.mjs"
import switchComp from "./src/components/ui/switch.manifest.mjs"
import table from "./src/components/ui/table.manifest.mjs"
import textarea from "./src/components/ui/textarea.manifest.mjs"

// Forms
import dropzone from "./src/components/forms/dropzone.manifest.mjs"
import field from "./src/components/forms/field.manifest.mjs"

// Blocks
import hero from "./src/components/blocks/hero.manifest.mjs"
import mediaFrame from "./src/components/blocks/media-frame.manifest.mjs"
import blockquote from "./src/components/blocks/blockquote.manifest.mjs"
import callout from "./src/components/blocks/callout.manifest.mjs"

// Layout surfaces
import chrome from "./src/components/layout/chrome.manifest.mjs"
import section from "./src/components/layout/section.manifest.mjs"
import layer from "./src/components/layout/layer.manifest.mjs"

// Layout arrangement
import container from "./src/components/layout/container.manifest.mjs"
import grid from "./src/components/layout/grid.manifest.mjs"
import gridItem from "./src/components/layout/grid-item.manifest.mjs"
import inline from "./src/components/layout/inline.manifest.mjs"
import spacer from "./src/components/layout/spacer.manifest.mjs"
import stack from "./src/components/layout/stack.manifest.mjs"

/** Component file → its manifest. */
export const components = {
  // UI
  "src/components/ui/button.tsx": button,
  "src/components/ui/badge.tsx": badge,
  "src/components/ui/card.tsx": card,
  "src/components/ui/checkbox.tsx": checkbox,
  "src/components/ui/input.tsx": input,
  "src/components/ui/label.tsx": label,
  "src/components/ui/radio-group.tsx": radioGroup,
  "src/components/ui/select.tsx": select,
  "src/components/ui/switch.tsx": switchComp,
  "src/components/ui/table.tsx": table,
  "src/components/ui/textarea.tsx": textarea,
  // Forms
  "src/components/forms/dropzone.tsx": dropzone,
  "src/components/forms/field.tsx": field,
  // Blocks
  "src/components/blocks/hero.tsx": hero,
  "src/components/blocks/media-frame.tsx": mediaFrame,
  "src/components/blocks/blockquote.tsx": blockquote,
  "src/components/blocks/callout.tsx": callout,
  // Layout surfaces
  "src/components/layout/chrome.tsx": chrome,
  "src/components/layout/section.tsx": section,
  "src/components/layout/layer.tsx": layer,
  // Layout arrangement
  "src/components/layout/container.tsx": container,
  "src/components/layout/grid.tsx": grid,
  "src/components/layout/grid-item.tsx": gridItem,
  "src/components/layout/inline.tsx": inline,
  "src/components/layout/spacer.tsx": spacer,
  "src/components/layout/stack.tsx": stack,
}

// --- the census ---------------------------------------------------------------
// Which files must have a manifest. Same include/exclude shape as
// principles.config.mjs — rules as data, per AGENTS.md, not paths hardcoded in
// the checker.
//
// `src/components/site/` is deliberately absent: the landing page is not DS
// surface, so its components are out of scope rather than excluded-with-reason.
export const mirrorScope = {
  include: ["src/components/{ui,forms,blocks,layout}/*.tsx"],
  exclude: ["src/**/*.stories.tsx"],
}

// --- deliberately not mirrored --------------------------------------------------
// In a `mirrored: false` section, `props` is a fingerprint of the component's
// public prop signature at the time the judgment was made; the guard recomputes
// it every run and fails on a mismatch. It makes NO claim about whether a
// component *ought* to be mirrored — that is design judgment and three attempts
// to derive it from source all failed (Layer is mirrored and paints no surface;
// Container has a closed `size` enum and stays native). It only asks: has the
// thing you judged changed shape since you judged it?
//
// The six are native because Chrome/Section/Layer are visual surfaces, so they
// earn component corollaries. Pure-arrangement primitives would mirror as empty
// frames — there is nothing for a designer to grab.

/** The `figma` sections that mirror a component, in listed order. */
export const figmaManifests = Object.values(components)
  .filter((m) => m.figma && m.figma.mirrored !== false)
  .map((m) => m.figma)

export default components
