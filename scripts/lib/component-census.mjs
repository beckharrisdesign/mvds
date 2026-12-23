// The component census: is every component file listed with a manifest, is every
// manifest on disk listed, and does each one say whether Figma mirrors it?
//
// Pure over its inputs (a file list, the listed manifests, a reader), so each
// failure can be planted in a test instead of in the repo.
import { sliceBalanced } from "./manifest-axis-sources.mjs"

/** `src/…/button.tsx` → `src/…/button.manifest.mjs` */
export const manifestPathFor = (file) => file.replace(/\.tsx$/, ".manifest.mjs")

function globToRegExp(glob) {
  let out = ""
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === "*") {
      if (glob[i + 1] === "*") {
        i++
        if (glob[i + 1] === "/") i++
        out += "(?:.*/)?"
      } else out += "[^/]*"
    } else if (c === "{") {
      const end = glob.indexOf("}", i)
      out += `(?:${glob.slice(i + 1, end).split(",").map((s) => s.trim()).join("|")})`
      i = end
    } else if (c === "?") out += "[^/]"
    else out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&")
  }
  return new RegExp(`^${out}$`)
}

/** The component files in `scope`, out of `files`. */
export function componentFiles(files, scope) {
  const includes = scope.include.map(globToRegExp)
  const excludes = (scope.exclude ?? []).map(globToRegExp)
  return files
    .filter((f) => includes.some((re) => re.test(f)) && !excludes.some((re) => re.test(f)))
    .sort()
}

// The fingerprint: the component's destructured public prop names, sorted.
// Every layout primitive declares them the same way — `function X({ a, b, ... })`
// — so this is a stable, cheap signature. It is NOT a judgment about whether the
// component should be mirrored; it only answers "has the thing you judged
// changed shape since you judged it?"
export function propSignature(src, ctx) {
  const m = src.match(/(?:export\s+)?function\s+[A-Z][A-Za-z0-9_]*\s*\(\s*\{/)
  if (!m) throw new Error(`${ctx}: no destructured component signature found`)
  const inner = sliceBalanced(src, src.indexOf("{", m.index + m[0].length - 1))
  if (inner === null) throw new Error(`${ctx}: unbalanced props destructuring`)
  const names = []
  for (const part of inner.split(/,(?![^{[]*[}\]])/)) {
    const t = part.trim()
    if (!t || t.startsWith("...")) continue
    const name = t.match(/^([A-Za-z_$][\w$]*)/)?.[1]
    if (name) names.push(name)
  }
  return [...new Set(names)].sort().join("|")
}

/**
 * Manifests on disk against manifests listed in components.config.mjs. A file
 * nobody lists is invisible to every other check, so it fails here.
 * @returns {string[]} messages
 */
export function checkManifestList({ files, components, scope }) {
  const out = []
  const listed = new Set(Object.keys(components).map(manifestPathFor))
  const onDisk = new Set(files.filter((f) => f.endsWith(".manifest.mjs")))
  const candidates = new Set(componentFiles(files, scope))
  for (const f of onDisk) {
    if (!listed.has(f)) out.push(`${f} exists but isn't listed in components.config.mjs → list it there`)
  }
  for (const file of Object.keys(components)) {
    if (!onDisk.has(manifestPathFor(file))) {
      out.push(`components.config.mjs lists ${file}, but ${manifestPathFor(file)} doesn't exist → add it or remove the entry`)
    }
    if (!candidates.has(file)) {
      out.push(`components.config.mjs lists ${file}, which isn't a component file in \`mirrorScope\` → fix the path or remove the entry`)
    }
  }
  return out
}

/**
 * Every component file is mirrored or excluded. Three states, no fourth: a file
 * that is neither fails, and so does a section that claims both.
 *
 * @param {{ files: string[], components: Record<string, any>, scope: any, read: (f: string) => string }} input
 * @returns {{ errors: string[], classified: number, mirrored: number, excluded: number }}
 */
export function checkFigmaCoverage({ files, components, scope, read }) {
  const errors = []
  const candidates = componentFiles(files, scope)
  let mirrored = 0
  let excluded = 0
  for (const file of candidates) {
    const path = manifestPathFor(file)
    const figma = components[file]?.figma
    if (!figma) {
      errors.push(
        `${file} is neither mirrored nor excluded.\n` +
          `      → give ${path} a \`figma\` section that describes the mirror, and list it in components.config.mjs\n` +
          `      → or, if it is deliberately native, make that section \`{ mirrored: false, reason, props }\``
      )
      continue
    }
    if (figma.mirrored !== false) {
      mirrored++
      if (figma.code?.file !== file) {
        errors.push(`${path} describes ${figma.code?.file ?? "no file"}, but it is listed for ${file} → make \`figma.code.file\` match`)
      }
      continue
    }
    excluded++
    if (figma.axes || figma.code) {
      errors.push(`${path} is BOTH mirrored and \`mirrored: false\` → keep the mirror description or the exclusion, not both`)
    }
    if (!figma.reason?.trim()) errors.push(`${path} is \`mirrored: false\` with no reason`)
    let actual
    try {
      actual = propSignature(read(file), file)
    } catch (e) {
      errors.push(e.message)
      continue
    }
    if (actual !== figma.props) {
      errors.push(
        `${file} changed shape since it was judged not-mirrored — re-confirm the reason, then update \`props\` in ${path}.\n` +
          `      recorded:   ${figma.props}\n` +
          `      recomputed: ${actual}\n` +
          `      reason on record: "${figma.reason}"`
      )
    }
  }
  return { errors, classified: candidates.length, mirrored, excluded }
}
