// Manifest-driven golden-rule gate. Reads the principle manifest (principles.config
// .mjs), resolves it through the context cascade (principles.resolve.mjs — no layers
// this round), then scans the source tree, asserting every enabled principle. Mirrors
// scripts/check-contrast.mjs: parse the source of truth, iterate a declared data set,
// collect failures, print a readable list, exit non-zero.
//
//   npm run check:principles            full-tree scan (CI / pre-ship gate)
//   node scripts/check-principles.mjs --file <path>   single file (edit-guard hook)
//
// Exit codes: 0 = clean (or warn-only). 1 = errors (script/CI). 2 = errors in
// --file mode (surfaces to the agent via the PostToolUse hook).

import { readFileSync, existsSync, readdirSync, statSync } from "node:fs"
import { fileURLToPath, pathToFileURL } from "node:url"
import { dirname, join, relative, sep } from "node:path"
import { resolveManifest, selectContextLayers } from "../principles.resolve.mjs"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")

const lib = (name) => import(pathToFileURL(join(ROOT, "scripts/lib", name)))
const { scanText } = await import(pathToFileURL(join(ROOT, "scripts/lib/principle-scan.mjs")))

// --- args --------------------------------------------------------------------
const argv = process.argv.slice(2)
const fileFlag = argv.indexOf("--file")
const singleFile = fileFlag !== -1 ? argv[fileFlag + 1] : null

// --- glob -> RegExp (supports **, *, ?, {a,b}) -------------------------------
function globToRegExp(glob) {
  let re = "^"
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === "*") {
      if (glob[i + 1] === "*") {
        i++
        if (glob[i + 1] === "/") {
          i++
          re += "(?:[^/]*/)*" // ** / -> zero or more path segments
        } else {
          re += ".*" // trailing ** -> anything, slashes included
        }
      } else {
        re += "[^/]*" // * -> within a segment
      }
    } else if (c === "{") {
      const end = glob.indexOf("}", i)
      const alts = glob
        .slice(i + 1, end)
        .split(",")
        .map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      re += "(?:" + alts.join("|") + ")"
      i = end
    } else if (c === "?") {
      re += "[^/]"
    } else if (".+^$()|[]\\".includes(c)) {
      re += "\\" + c
    } else {
      re += c
    }
  }
  return new RegExp(re + "$")
}

const matchesAny = (path, globs) => globs.some((g) => globToRegExp(g).test(path))

// --- file enumeration --------------------------------------------------------
// Walk the source roots once; principles filter this set by their own
// include/exclude globs. `examples/` is in the walk so the starter app a
// newcomer copies is held to the same golden rules as the system itself —
// a starter that broke the rules would teach them wrong.
const ROOTS = ["src", "examples"]

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name === ".git") continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, acc)
    else acc.push(relative(ROOT, full).split(sep).join("/"))
  }
  return acc
}

const ALL_FILES = (() => {
  if (singleFile) {
    // Normalise the hook-supplied path (often absolute) to ROOT-relative POSIX.
    const rel = relative(ROOT, singleFile).split(sep).join("/")
    return [rel]
  }
  return ROOTS.filter((r) => existsSync(join(ROOT, r))).flatMap((r) =>
    walk(join(ROOT, r))
  )
})()

function filesFor(principle) {
  return ALL_FILES.filter(
    (f) =>
      matchesAny(f, principle.scope.include) &&
      !matchesAny(f, principle.scope.exclude)
  )
}

// --- checks ------------------------------------------------------------------
// Each returns findings: { file, line, snippet }[]. The line matching itself
// lives in scripts/lib/principle-scan.mjs as a pure function over text, so a new
// pattern can be fed its violation in a test instead of being planted in the
// repo to see whether it fires.
//
// `forbid-source` and `forbid-classname` now share one matcher. They were two
// near-identical copies differing only in whether they honoured `check.allow`;
// the shared matcher honours it for both, which no record relies on today (only
// forbid-classname records carry an `allow`) and is the behaviour either kind
// would want. The two names stay distinct in the manifest because they describe
// what the pattern is ABOUT — a source construct vs. a utility class — which is
// what a reader and the landing page's `checkKind` are reading.
const scanFile = (file, p) =>
  scanText(readFileSync(join(ROOT, file), "utf8"), p).map((f) => ({ file, ...f }))

const runForbidSource = scanFile
const runForbidClassName = scanFile

function runRequireSibling(file, p) {
  const companion = p.check.companion(file)
  if (existsSync(join(ROOT, companion))) return []
  return [{ file, line: 0, snippet: `(missing ${companion})` }]
}

// Judged once for the whole project, because a part's parent can be in another
// file. In --file mode that means a caller's edit reports the wrapper it broke.
let usageSummary = null
async function runComponentUsage(p) {
  const { components } = await import(pathToFileURL(join(ROOT, "components.config.mjs")))
  const { checkUsage, formatFinding } = await lib("component-usage.mjs")
  const { checkUsageManifests, gatherUsage } = await lib("usage-manifests.mjs")
  const { codeFiles, diskHost } = await lib("usage-host.mjs")
  const files = ROOTS.filter((r) => existsSync(join(ROOT, r))).flatMap((r) => codeFiles(ROOT, r))
  const { uses, findings: found } = checkUsage({
    host: diskHost(ROOT),
    files: files.filter((f) => matchesAny(f, p.scope.include) && !matchesAny(f, p.scope.exclude)),
    usage: gatherUsage(components),
    library: components,
  })
  const hits = found
    .filter((f) => !singleFile || [f.file, f.related?.file].includes(ALL_FILES[0]))
    .map((f) => ({ file: f.file, line: f.line, block: formatFinding(f) }))
  if (singleFile) return hits

  // The manifests against the code needs the type checker, so only the full run
  // pays for it. CI does the full run on every PR.
  const { componentApi } = await lib("component-api.mjs")
  const { errors, classified, withRules } = checkUsageManifests(components, componentApi(ROOT))
  usageSummary = `${uses} component uses checked · ${classified} components classified (${withRules} with rules, ${classified - withRules} with a reason for none)`
  return [...errors.map((e) => ({ file: e.file, line: 0, block: `${e.file}  manifest\n  ${e.message}` })), ...hits]
}

const DISPATCH = {
  "forbid-source": runForbidSource,
  "forbid-classname": runForbidClassName,
  "require-sibling-file": runRequireSibling,
}

// --- run ---------------------------------------------------------------------
const base = (await import(pathToFileURL(join(ROOT, "principles.config.mjs")))).default
const manifest = resolveManifest(base, selectContextLayers())

const enabled = manifest.principles.filter((p) => p.enabled && p.severity !== "off")

// Guiding principles carry no automated check — they are upheld by human and
// agent judgment at design time. They are counted and reported, never run, and
// an unknown kind still throws so a typo can't silently disable a real check.
const guiding = enabled.filter((p) => p.check.kind === "guiding")
const active = enabled.filter((p) => p.check.kind !== "guiding")
const findings = [] // { principle, severity, file, line, snippet }

for (const p of active) {
  if (p.check.kind === "component-usage") {
    if (singleFile && !filesFor(p).length) continue
    for (const hit of await runComponentUsage(p)) findings.push({ principle: p, severity: p.severity, ...hit })
    continue
  }
  const run = DISPATCH[p.check.kind]
  if (!run) throw new Error(`Unknown check kind "${p.check.kind}" for principle ${p.id}`)
  for (const file of filesFor(p)) {
    for (const hit of run(file, p)) {
      findings.push({ principle: p, severity: p.severity, ...hit })
    }
  }
}

// --- report ------------------------------------------------------------------
const errors = findings.filter((f) => f.severity === "error")
const warns = findings.filter((f) => f.severity === "warn")
// Report what was CHECKED, not what was walked. `ALL_FILES` is the raw walk of
// src/ + examples/, so it also picks up whatever happens to sit in those roots —
// gitignored build artifacts included. No principle examines them: every scope
// is extension-filtered to {ts,tsx}, so `filesFor` drops them before any check
// runs. Reporting the walk count therefore claimed coverage of files nothing
// looked at, and worse, the number moved with local state: `verify:consumer`
// leaves examples/starter/package-lock.json and tsconfig.tsbuildinfo behind, and
// the count silently went 87 -> 89 — a figure the generated snapshot records and
// the landing page displays. Count the union of what the active principles
// actually examine, so the claim is true and reproducible from a clean checkout.
const checkedFiles = singleFile
  ? ALL_FILES
  : [...new Set(active.flatMap(filesFor))]
const scope = singleFile ? ALL_FILES[0] : `${checkedFiles.length} files`

const guidingNote = guiding.length
  ? ` (+${guiding.length} guiding, by judgment)`
  : ""

if (usageSummary) console.log(`  component-usage: ${usageSummary}`)

if (!findings.length) {
  console.log(
    `✓ ${scope} clear ${active.length} enforced MVDS principles (light + dark)${guidingNote}.`
  )
  process.exit(0)
}

// Group findings by principle for a readable, actionable report.
const byPrinciple = new Map()
for (const f of findings) {
  if (!byPrinciple.has(f.principle.id)) byPrinciple.set(f.principle.id, [])
  byPrinciple.get(f.principle.id).push(f)
}

console.error(`✗ MVDS principle violations (${findings.length}):\n`)
for (const [id, list] of byPrinciple) {
  const p = list[0].principle
  console.error(`  [${id}] ${p.severity} — ${p.description}`)
  for (const f of list) {
    if (f.block) {
      console.error(f.block.replace(/^/gm, "    ") + "\n")
      continue
    }
    const loc = f.line ? `${f.file}:${f.line}` : f.file
    console.error(`    ${loc}   ${f.snippet}`)
  }
  console.error(`    → ${p.fix}${p.docs ? `  (${p.docs})` : ""}\n`)
}
console.error(
  `Scanned ${scope} against ${active.length} enforced principles${guidingNote}. ${errors.length} error(s), ${warns.length} warning(s).`
)

if (errors.length) process.exit(singleFile ? 2 : 1)
process.exit(0) // warn-only: print but don't fail
