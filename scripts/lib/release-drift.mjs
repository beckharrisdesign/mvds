// Release drift: is what merged actually reaching consumers?
//
// The failure this exists for, twice: 0.5.0 shipped on 2026-10-13, then eighteen
// PRs merged — Table, two new principles, an AA contrast fix — while
// CHANGELOG.md's `Unreleased` said "Nothing yet." and npm kept serving 0.5.0 for
// two months. Before that, #112 had to *reconstruct* `Unreleased` from 22 merged
// PRs because nothing had been landing there. Every other gate was green both
// times, because no gate looked at the gap between `main` and the registry.
//
// Pure function over its inputs (AGENTS.md rule 3): the caller gathers git
// history and files; this only reads what it is handed. No git, no fs.
//
// Four checks, each a finding with an id so a test can assert on what was SAID:
//
//   D1 version-section   package.json's version has a `## [x.y.z]` section.
//                        A bump with no entry is a release nobody can read.
//   D2 unrecorded        every feat/fix PR since the last release tag is named
//                        (`#N`) in a section newer than that tag — `Unreleased`
//                        or the version being cut. A PR that is deliberately not
//                        user-facing is still named, in an HTML comment, so the
//                        skip is a record with a reason and never a silence.
//   D3 release-owed      releasable work has sat unreleased longer than
//                        `maxAgeDays` while package.json still names the tagged
//                        version. Recording it is not shipping it.
//   D4 starter-pin       examples/starter's caret pin covers the current
//                        version. On 0.x a caret pins the minor, so ^0.5.0 never
//                        resolves to 0.6.0 and the documented starter silently
//                        stays a release behind.
//   D5 untagged          package.json moved past the last tag more than
//                        `maxUntaggedDays` ago and nobody pushed the tag. D3
//                        stands down while a release is being cut; this is what
//                        stops "being cut" from becoming a permanent state.

/** Conventional-commit types that change what a consumer installs or reads. */
export const RELEASABLE_TYPES = ["feat", "fix"]

/** Default ceiling for D3, in days. */
export const DEFAULT_MAX_AGE_DAYS = 30

/** Default ceiling for D5, in days: a merged bump is tagged within a week. */
export const DEFAULT_MAX_UNTAGGED_DAYS = 7

const SECTION_RE = /^## \[([^\]]+)\]/gm

/**
 * Split a Keep-a-Changelog file into its `## [...]` sections, in file order.
 * @param {string} changelog
 * @returns {{ name: string, body: string }[]}
 */
export function changelogSections(changelog) {
  const heads = [...changelog.matchAll(SECTION_RE)]
  return heads.map((m, i) => ({
    name: m[1],
    body: changelog.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : undefined),
  }))
}

/**
 * Parse a conventional-commit subject.
 * @param {string} subject
 * @returns {{ type: string | null, pr: number | null }}
 */
export function parseSubject(subject) {
  const type = /^([a-z]+)(\([^)]*\))?!?:/.exec(subject)?.[1] ?? null
  const pr =
    /\(#(\d+)\)\s*$/.exec(subject)?.[1] ?? /^Merge pull request #(\d+)/.exec(subject)?.[1] ?? null
  return { type, pr: pr === null ? null : Number(pr) }
}

/**
 * @typedef {{ sha: string, date: string, subject: string, types?: string[] }} Commit
 *   `types` is for merge commits: the conventional types of the commits the merge
 *   brought in, since the merge subject itself carries none.
 *
 * @typedef {{ id: "D1"|"D2"|"D3"|"D4", level: "error", message: string }} Finding
 *
 * @param {{
 *   changelog: string,
 *   version: string,           // package.json version
 *   lastTag: string | null,    // newest v* tag reachable from HEAD, e.g. "v0.5.0"
 *   commits: Commit[],         // first-parent commits after lastTag, newest first
 *   starterRange?: string,     // examples/starter's mvds range, e.g. "^0.6.0"
 *   currentPr?: number | null, // the PR under test; claims commits with no (#N)
 *   versionSince?: string | null, // YYYY-MM-DD the current version landed on this branch
 *   today: string,             // YYYY-MM-DD
 *   maxAgeDays?: number,
 *   maxUntaggedDays?: number,
 * }} input
 * @returns {{ findings: Finding[], releasable: { pr: number | null, subject: string, date: string }[] }}
 */
export function checkReleaseDrift({
  changelog,
  version,
  lastTag,
  commits,
  starterRange,
  currentPr = null,
  versionSince = null,
  today,
  maxAgeDays = DEFAULT_MAX_AGE_DAYS,
  maxUntaggedDays = DEFAULT_MAX_UNTAGGED_DAYS,
}) {
  /** @type {Finding[]} */
  const findings = []
  const sections = changelogSections(changelog)
  const tagVersion = lastTag ? lastTag.replace(/^v/, "") : null

  // D1 — the version being declared has an entry.
  if (!sections.some((s) => s.name === version)) {
    findings.push({
      id: "D1",
      level: "error",
      message: `package.json is ${version} but CHANGELOG.md has no "## [${version}]" section`,
    })
  }

  // Everything above the last tagged release's section is "not yet released".
  const tagIndex = tagVersion ? sections.findIndex((s) => s.name === tagVersion) : -1
  const pending = tagIndex === -1 ? sections : sections.slice(0, tagIndex)
  const pendingText = pending.map((s) => s.body).join("\n")
  const named = new Set([...pendingText.matchAll(/#(\d+)\b/g)].map((m) => Number(m[1])))

  const releasable = []
  for (const c of commits) {
    const { type, pr } = parseSubject(c.subject)
    const types = c.types?.length ? c.types : type ? [type] : []
    if (!types.some((t) => RELEASABLE_TYPES.includes(t))) continue
    releasable.push({ pr: pr ?? currentPr, subject: c.subject, date: c.date })
  }

  // D2 — each releasable PR is named somewhere above the last release.
  const missing = [...new Set(releasable.map((r) => r.pr).filter((pr) => pr !== null))]
    .filter((pr) => !named.has(pr))
    .sort((a, b) => a - b)
  if (missing.length) {
    findings.push({
      id: "D2",
      level: "error",
      message:
        `feat/fix PR(s) since ${lastTag ?? "the first commit"} not named in CHANGELOG.md above ` +
        `[${tagVersion ?? "—"}]: ${missing.map((n) => `#${n}`).join(", ")}. ` +
        `Add an entry under Unreleased, or name it in an <!-- internal: #N — reason --> comment.`,
    })
  }

  // D3 — releasable work is waiting, and no release is being cut.
  if (releasable.length && tagVersion === version) {
    const oldest = releasable.map((r) => r.date).sort()[0]
    const age = daysBetween(oldest, today)
    if (age > maxAgeDays) {
      findings.push({
        id: "D3",
        level: "error",
        message:
          `${releasable.length} feat/fix commit(s) have waited ${age} days since ${lastTag} ` +
          `(ceiling ${maxAgeDays}). Cut a release: roll Unreleased into a dated section and bump package.json.`,
      })
    }
  }

  // D4 — the documented starter resolves to this version.
  if (starterRange !== undefined && !caretCovers(starterRange, version)) {
    findings.push({
      id: "D4",
      level: "error",
      message: `examples/starter pins ${starterRange}, which does not resolve to ${version}`,
    })
  }

  // D5 — a bumped version that was never tagged, so never published.
  if (tagVersion !== null && tagVersion !== version && versionSince) {
    const age = daysBetween(versionSince, today)
    if (age > maxUntaggedDays) {
      findings.push({
        id: "D5",
        level: "error",
        message:
          `package.json has said ${version} for ${age} days but the newest tag is ${lastTag} ` +
          `(ceiling ${maxUntaggedDays}). Push v${version} on the release merge commit to publish it.`,
      })
    }
  }

  return { findings, releasable }
}

/**
 * Does a caret range cover `version`? Only the `^x.y.z` form the starter uses;
 * anything else is reported as not covering, so an unrecognised pin fails
 * instead of passing unread.
 */
export function caretCovers(range, version) {
  const r = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range.trim())
  const v = /^(\d+)\.(\d+)\.(\d+)/.exec(version)
  if (!r || !v) return false
  const [rM, rm, rp] = r.slice(1).map(Number)
  const [vM, vm, vp] = v.slice(1).map(Number)
  if (rM !== vM) return false
  if (rM === 0) return rm === vm && vp >= rp // 0.x: the caret pins the minor
  return vm > rm || (vm === rm && vp >= rp)
}

function daysBetween(from, to) {
  return Math.floor((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 86_400_000)
}
