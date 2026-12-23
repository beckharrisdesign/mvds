// Consumer-path verification — proves the documented install actually works.
//
//   npm run verify:consumer            install from the PUBLIC npm registry
//   npm run verify:consumer -- --local pack this repo and install THAT tarball
//
// Why two modes:
//   default  answers "can a stranger follow docs/CONSUMING.md today?" — it
//            installs the PUBLISHED package exactly as a newcomer would, with no
//            auth and no .npmrc. This is the gate that catches doc drift (the
//            docs claimed GitHub Packages + a PAT long after the move to public
//            npm). It deliberately does NOT test this branch's source.
//   --local  answers "will the NEXT release still work?" — packs the working
//            tree via npm pack and installs that tarball instead. Run it before
//            cutting a release.
//
// Auto-fallback: if the starter's pin (e.g. ^0.3.0) is not on the public
// registry yet — the release-PR chicken-and-egg — default mode falls back to
// --local automatically and says so. Forced `--local` always packs.
//
// Either way the assertions are the same: the starter must install clean, build
// clean, and emit CSS that proves the token layer AND the `@source` line landed.
// The component usage rules and `mvds-check` must arrive and work there too.
//
// Exit codes: 0 = the path works. 1 = it does not (with the reason printed).

import { execFileSync, spawnSync } from "node:child_process"
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const STARTER = join(ROOT, "examples", "starter")
const STARTER_PKG = join(STARTER, "package.json")
const FORCED_LOCAL = process.argv.includes("--local")

function run(cmd, args, cwd, label) {
  process.stdout.write(`\n$ ${cmd} ${args.join(" ")}   (${label})\n`)
  execFileSync(cmd, args, { cwd, stdio: "inherit" })
}

const failures = []
function assert(condition, what, why) {
  if (condition) {
    console.log(`  ✓ ${what}`)
  } else {
    console.log(`  ✗ ${what}`)
    failures.push(`${what} — ${why}`)
  }
}

/** True when the public registry has at least one version matching `range`. */
function rangeOnRegistry(range) {
  try {
    execFileSync(
      "npm",
      ["view", `@beckharrisdesign/mvds@${range}`, "version"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    )
    return true
  } catch {
    return false
  }
}

// --- 0. sanity ------------------------------------------------------------------
if (!existsSync(STARTER_PKG)) {
  console.error(`No starter app at ${STARTER}`)
  process.exit(1)
}

const starterPkg = JSON.parse(readFileSync(STARTER_PKG, "utf8"))
const pin = starterPkg.dependencies?.["@beckharrisdesign/mvds"]
if (!pin) {
  console.error(
    `examples/starter/package.json has no @beckharrisdesign/mvds dependency`
  )
  process.exit(1)
}

// --- mode -----------------------------------------------------------------------
let useLocal = FORCED_LOCAL
if (!FORCED_LOCAL && !rangeOnRegistry(pin)) {
  console.log(
    `\nPinned range @beckharrisdesign/mvds@${pin} is not on the public registry yet.`
  )
  console.log(
    `Falling back to --local (pack this working tree) so a release bump stays verifiable.\n`
  )
  useLocal = true
}

// --- 1. clean the starter so the install is genuinely fresh ---------------------
// A stranger has no node_modules and no lockfile. Neither may we.
for (const junk of ["node_modules", "package-lock.json", "dist"]) {
  rmSync(join(STARTER, junk), { recursive: true, force: true })
}

// --- 2. install ------------------------------------------------------------------
// No .npmrc is written anywhere: if the package needed auth, this step fails —
// which is precisely the regression we want to catch.
let tarball = null
if (useLocal) {
  // build:lib needs the repo's own deps (consumer-path CI skips npm ci on
  // purpose for the published path — install them here only when packing).
  if (!existsSync(join(ROOT, "node_modules"))) {
    run("npm", ["ci", "--no-audit", "--no-fund"], ROOT, "repo deps for build:lib")
  }
  const packDir = mkdtempSync(join(tmpdir(), "mvds-pack-"))
  run("npm", ["run", "build:lib"], ROOT, "build the library first")
  const packed = execFileSync("npm", ["pack", "--pack-destination", packDir], {
    cwd: ROOT,
  })
    .toString()
    .trim()
    .split("\n")
    .pop()
  tarball = join(packDir, packed)
  console.log(`\nPacked working tree → ${tarball}`)

  // Point the starter at the tarball for this install only — a fresh
  // `npm install` against an unpublished ^X.Y.Z pin would ETARGET before we
  // could overlay. Restore package.json afterwards so the tree stays clean.
  const original = readFileSync(STARTER_PKG, "utf8")
  const pkg = JSON.parse(original)
  pkg.dependencies["@beckharrisdesign/mvds"] = tarball
  writeFileSync(STARTER_PKG, `${JSON.stringify(pkg, null, 2)}\n`)
  try {
    run(
      "npm",
      ["install", "--no-audit", "--no-fund"],
      STARTER,
      "fresh install from local tarball"
    )
  } finally {
    writeFileSync(STARTER_PKG, original)
  }
} else {
  run(
    "npm",
    ["install", "--no-audit", "--no-fund"],
    STARTER,
    "fresh install from public npm"
  )
}

// --- 3. build --------------------------------------------------------------------
run("npm", ["run", "build"], STARTER, "typecheck + vite build")

// --- 4. assert the build actually produced a styled app -------------------------
const assetsDir = join(STARTER, "dist", "assets")
const cssFile = existsSync(assetsDir)
  ? readdirSync(assetsDir).find((f) => f.endsWith(".css"))
  : null

console.log("\nChecking the emitted CSS:")
if (!cssFile) {
  failures.push("no CSS emitted — the Tailwind/Vite wiring did not run")
  console.log("  ✗ a stylesheet was emitted")
} else {
  const css = readFileSync(join(assetsDir, cssFile), "utf8")

  // The token layer arrived (styles.css import resolved).
  assert(
    css.includes("--background:") && css.includes("--primary:"),
    "token layer is present",
    "the @import of @beckharrisdesign/mvds/styles.css did not resolve"
  )

  // Dark mode ships as a `.dark` class on a root ancestor, not
  // prefers-color-scheme. The DIRECT proof it survived the build is the raw
  // `.dark { --token: … }` override block from styles.css passing through as
  // plain CSS — this holds regardless of whether any component happens to use a
  // `dark:` utility. (A `dark:` utility ALSO compiles, against the token layer's
  // `@custom-variant dark (&:is(.dark *))`, into `:is(.dark *)` selectors — but
  // that is the indirect signal; assert the token block head-on.)
  assert(
    /\.dark\s*\{[^}]*--background/.test(css),
    "dark-mode token overrides are emitted",
    "the .dark { … } token block from styles.css did not survive the build"
  )

  // The semantic type ramp made it through as real utilities.
  assert(
    /\.text-h2\b/.test(css),
    "semantic type ramp is emitted",
    "the @theme type ramp did not become utilities"
  )

  // THE @source CHECK. `bg-success` and `rounded-xl` appear only inside the
  // PACKAGE's components (badge.tsx / card.tsx in dist-lib), never in the
  // starter's own source. If the @source line pointing at dist-lib were missing,
  // Tailwind could not see them and would emit neither — the classic
  // "components render but are unstyled" failure.
  assert(
    /\.bg-success\b/.test(css) || css.includes("bg-success"),
    "package-only utilities are emitted (@source dist-lib works)",
    "Tailwind never scanned dist-lib — components would render unstyled"
  )
  assert(
    /\.rounded-xl\b/.test(css),
    "package component utilities are emitted",
    "Tailwind never scanned dist-lib — components would render unstyled"
  )

  console.log(`\n  (${cssFile}, ${(css.length / 1024).toFixed(1)} kB)`)
}

// --- 5. the usage rules and the check arrived, and work from here ----------------
const installed = join(STARTER, "node_modules", "@beckharrisdesign", "mvds")
const installedVersion = JSON.parse(readFileSync(join(installed, "package.json"), "utf8")).version
if (!useLocal && installedVersion === "0.7.0") {
  console.log("\nComponent usage rules: 0.7.0 was published before they existed, so there is nothing to check.")
} else {
  console.log("\nChecking the component usage rules:")
  const rulesPath = join(installed, "dist-lib", "component-usage.json")
  const rules = existsSync(rulesPath) ? JSON.parse(readFileSync(rulesPath, "utf8")) : {}
  const entries = Object.values(rules.components ?? {})
  const allRules = entries.flatMap((c) => c.rules ?? [])
  assert(
    rules.mvds === installedVersion && allRules.length > 0 && allRules.every((r) => r.reason && r.fix),
    `rules for ${entries.length} components, each with a reason and a fix`,
    "component-usage.json is missing, empty, or for another version"
  )
  const keys = new Set()
  JSON.stringify(rules, (key, value) => (keys.add(key), value))
  assert(
    !["figma", "axes", "perOption", "mirrored"].some((k) => keys.has(k)),
    "no Figma data in them",
    "component-usage.json should carry the usage half of each manifest only"
  )

  // Run it the way an app would: the command npm put on the path.
  const check = (cwd, ...args) => {
    const r = spawnSync(join(STARTER, "node_modules", ".bin", "mvds-check"), args, { cwd, encoding: "utf8" })
    return { code: r.status, said: `${r.stdout}${r.stderr}` }
  }
  const starter = check(STARTER, "src")
  assert(
    starter.code === 0 && /✓ [1-9]\d* component uses checked/.test(starter.said),
    "the starter app passes, with its uses counted",
    starter.said
  )

  const planted = mkdtempSync(join(tmpdir(), "mvds-planted-"))
  writeFileSync(
    join(planted, "Bad.tsx"),
    `import { CardDescription } from "@beckharrisdesign/mvds"\nexport default () => <CardDescription>Small print</CardDescription>\n`
  )
  const { reason, fix } = rules.components?.CardDescription?.rules?.[0] ?? {}
  const names = (r) => r.said.includes("Bad.tsx:2  CardDescription  violation") && r.said.includes(reason) && r.said.includes(fix)
  const blocking = check(planted, ".")
  assert(blocking.code === 1 && names(blocking), "a planted mistake fails, with the reason and the fix", blocking.said)
  const report = check(planted, ".", "--report")
  assert(report.code === 0 && names(report), "--report lists the same mistake and passes", report.said)
  const broken = check(planted, "no-such-folder", "--report")
  assert(broken.code === 2 && /isn't a folder/.test(broken.said), "a bad argument fails even with --report", broken.said)
  rmSync(planted, { recursive: true, force: true })
}

// --- 6. report --------------------------------------------------------------------
const source = useLocal ? "the LOCAL working tree" : "the PUBLISHED npm package"
if (failures.length) {
  console.error(`\n✗ Consumer path is broken against ${source}:\n`)
  for (const f of failures) console.error(`  · ${f}`)
  console.error("")
  process.exit(1)
}
console.log(`\n✓ Consumer path verified against ${source}.`)
if (useLocal && !FORCED_LOCAL) {
  console.log(
    `  (auto-fallback: ${pin} was not on the registry yet — re-run after publish to gate the live install)`
  )
} else if (!useLocal) {
  console.log("  A fresh clone can install with no auth and build a styled app.")
}
console.log("")
