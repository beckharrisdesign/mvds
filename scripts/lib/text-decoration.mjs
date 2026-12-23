// Text-decoration gate — code ↔ manifest ↔ recorded Figma, as pure functions.
//
// Written for Button's `link`: code and manifest said "no underline at rest"
// while MVDS Core underlined four of its six labels, and check:figma was green
// because no manifest field, lock record or check mentioned text decoration.
//
//   D0  a manifest `textDecoration` is `{ line, offset }` in a known vocabulary
//   D1  code ↔ manifest: the at-rest decoration in each cva class string equals
//       the manifest's declaration (hover:/focus: are code-only, so not "rest")
//   D2  manifest ↔ lock: every variant's expected decoration equals the one the
//       last component sync read back from Figma
//   D3  the lock has such a reading for every recorded component
//
// Two limits. D1 reads cva() strings only; a component without cva gets D2/D3.
// And CI cannot reach Figma, so the lock is RECORDED reality (as with T7): a
// hand edit in Figma surfaces when the next sync re-reads it, not before.
import { cvaBaseClasses, cvaOptionClasses } from "./manifest-axis-sources.mjs"

const LINES = { underline: "UNDERLINE", "line-through": "STRIKETHROUGH", "no-underline": null }

/** The unprefixed (at-rest) decoration of a class string, or null for none. */
export function restDecoration(classes) {
  let line = null
  let offset = null
  for (const c of classes.split(/\s+/)) {
    if (Object.hasOwn(LINES, c)) line = LINES[c]
    const o = /^underline-offset-(\d+)$/.exec(c)
    if (o) offset = Number(o[1])
  }
  return line && { line, offset }
}

const show = (d) =>
  d ? `${d.line}${d.offset == null ? "" : ` offset ${d.offset}px`}` : "none"

const UPDATE = "align the code and the component's *.manifest.mjs"
const SYNC = "re-run the component sync"

/** D0 + D1 for one manifest. */
export function checkCodeDecorations(errors, { manifest: m, src }) {
  const fail = (message) => errors.push({ component: m.name, message })
  const declared = [["base", m.base?.textDecoration]]
  for (const [axis, options] of Object.entries(m.perOption ?? {}))
    for (const [option, spec] of Object.entries(options))
      declared.push([`${axis}.${option}`, spec?.textDecoration])
  for (const [path, d] of declared) {
    if (d == null) continue
    const offsetOk = d.offset === null || typeof d.offset === "number"
    if (!["UNDERLINE", "STRIKETHROUGH"].includes(d.line) || !offsetOk)
      fail(`D0: ${path}.textDecoration must be { line: "UNDERLINE" | "STRIKETHROUGH", offset: <px> | null }, got ${JSON.stringify(d)}`)
  }

  const compare = (path, classes, want) => {
    const code = restDecoration(classes)
    if (show(code) !== show(want))
      fail(`D1: ${path} is decorated "${show(code)}" at rest in ${m.code.file} but "${show(want)}" in the manifest — ${UPDATE}`)
  }
  const basesSeen = new Set()
  for (const { name, source } of m.axes) {
    if (source.kind !== "cva") continue
    try {
      if (!basesSeen.has(source.export)) {
        basesSeen.add(source.export)
        compare("base", cvaBaseClasses(src, source.export, m.name), m.base?.textDecoration)
      }
      const classes = cvaOptionClasses(src, source.export, source.axis, m.name)
      for (const [option, value] of Object.entries(classes))
        compare(`${name}.${option}`, value, m.perOption?.[name]?.[option]?.textDecoration)
    } catch (e) {
      fail(`D1: ${e.message}`)
    }
  }
}

/** The decoration a manifest implies for one Figma variant, e.g. "variant=link, size=sm". */
function expectedDecoration(m, variantName) {
  const picked = Object.fromEntries(variantName.split(", ").map((p) => p.split("=")))
  let decoration = m.base?.textDecoration ?? null
  for (const { name } of m.axes) {
    const spec = m.perOption?.[name]?.[picked[name]]
    // Icon sizes swap the label out: no text, nothing to decorate.
    if (spec?.replaceChildren && !spec.replaceChildren.some((c) => c.type === "TEXT")) return null
    if (spec?.textDecoration !== undefined) decoration = spec.textDecoration
  }
  return decoration
}

/** D2 + D3 across every mirrored component. */
export function checkRecordedDecorations(errors, { manifests, lock }) {
  for (const m of manifests) {
    const entry = lock.components?.[m.name]
    if (!entry) continue // lock reconciliation already reports an unsynced component
    const fail = (message) => errors.push({ component: m.name, message })
    const recorded = lock.textDecoration?.components?.[m.name]
    if (!recorded) {
      fail(`D3: figma.lock.json records no text-decoration reading — ${SYNC}`)
      continue
    }
    // A single COMPONENT has no variants; its reading is keyed by its own name.
    const names = entry.variants ? Object.keys(entry.variants) : [m.name]
    for (const name of new Set([...names, ...Object.keys(recorded)])) {
      const want = names.includes(name) ? expectedDecoration(m, name) : null
      const got = recorded[name] ?? null
      if (show(want) !== show(got))
        fail(`D2: "${name}" was "${show(got)}" in Figma at the last sync but the manifest says "${show(want)}" — ${SYNC}`)
    }
  }
}
