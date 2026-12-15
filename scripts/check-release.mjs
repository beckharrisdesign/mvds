// Release drift gate — see scripts/lib/release-drift.mjs for what it checks and why.
//
//   npm run check:release
//
// Gathers the inputs (git history since the newest v* tag, CHANGELOG.md,
// package.json, the starter's pin) and hands them to the pure check. Needs full
// history and tags: in CI, check out with `fetch-depth: 0`. A shallow clone with
// no tag reachable is a hard error, never a silent pass — a gate that skips when
// it cannot see is the fail-open shape this repo keeps shipping.
//
// Env:
//   MVDS_PR_NUMBER   the PR under test; its unnumbered branch commits are claimed
//                    by it, so a feat/fix PR must name itself in Unreleased.
//   MVDS_RELEASE_MAX_AGE_DAYS   override D3's ceiling (default 30).
//
// Exits 1 on any finding. The CI job runs it on every PR and every push to main,
// so D3 and D5 surface on whatever lands next: a release owed is everyone's red.

import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { DEFAULT_MAX_AGE_DAYS, DEFAULT_MAX_UNTAGGED_DAYS, checkReleaseDrift } from "./lib/release-drift.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim()

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))
const starter = JSON.parse(readFileSync(join(ROOT, "examples/starter/package.json"), "utf8"))
const changelog = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8")

let lastTag
try {
  lastTag = git("describe", "--tags", "--abbrev=0", "--match", "v[0-9]*", "HEAD")
} catch {
  console.error(
    "✗ check:release — no v* tag is reachable from HEAD. In CI, check out with fetch-depth: 0; " +
      "locally, run `git fetch --tags`."
  )
  process.exit(1)
}

const SEP = "\x1f"
const log = git("log", "--first-parent", `--format=%H${SEP}%cs${SEP}%P${SEP}%s`, `${lastTag}..HEAD`)
const commits = log
  ? log.split("\n").map((line) => {
      const [sha, date, parents, subject] = line.split(SEP)
      const ps = parents.split(" ")
      // A merge commit carries no conventional type; read the commits it brought in.
      const types =
        ps.length > 1
          ? git("log", "--format=%s", `${ps[0]}..${ps[1]}`)
              .split("\n")
              .map((s) => /^([a-z]+)(\([^)]*\))?!?:/.exec(s)?.[1])
              .filter(Boolean)
          : undefined
      return { sha, date, subject, types }
    })
  : []

// When did package.json start saying this version? Empty when the bump is still
// uncommitted, which is the same as "today".
const versionSince =
  git("log", "-1", "--format=%cs", `-S"version": "${pkg.version}"`, "--", "package.json") || null

const prEnv = process.env.MVDS_PR_NUMBER
const { findings, releasable } = checkReleaseDrift({
  changelog,
  version: pkg.version,
  lastTag,
  commits,
  starterRange: starter.dependencies?.["@beckharrisdesign/mvds"],
  currentPr: prEnv ? Number(prEnv) : null,
  versionSince,
  today: new Date().toISOString().slice(0, 10),
  maxAgeDays: Number(process.env.MVDS_RELEASE_MAX_AGE_DAYS) || DEFAULT_MAX_AGE_DAYS,
  maxUntaggedDays: DEFAULT_MAX_UNTAGGED_DAYS,
})

const summary = `${pkg.version} · last tag ${lastTag} · ${commits.length} commit(s) since · ${releasable.length} feat/fix`
if (findings.length) {
  console.error(`✗ check:release — ${summary}`)
  for (const f of findings) console.error(`  ${f.id} ${f.message}`)
  process.exit(1)
}
console.log(`✓ check:release — ${summary}, all recorded`)
