// Proof for checkReleaseDrift. Each case feeds the shape of drift that actually
// shipped and asserts on what the check SAID — the finding id and its message —
// never on an exit code.
import { describe, expect, it } from "vitest"
import { caretCovers, checkReleaseDrift, parseSubject } from "./release-drift.mjs"

const RELEASED = `# Changelog

## [Unreleased]

Nothing yet.

## [0.5.0] - 2026-10-13

- Old work. ([#117](https://github.com/x/y/pull/117))
`

const base = {
  changelog: RELEASED,
  version: "0.5.0",
  lastTag: "v0.5.0",
  commits: [],
  starterRange: "^0.5.0",
  today: "2026-10-20",
}

const ids = (r) => r.findings.map((f) => f.id)

describe("checkReleaseDrift", () => {
  it("passes a freshly cut release with nothing merged since", () => {
    expect(checkReleaseDrift(base).findings).toEqual([])
  })

  it("D2: a merged feature that Unreleased never names — the 0.5.0 → 0.6.0 gap", () => {
    const r = checkReleaseDrift({
      ...base,
      commits: [
        { sha: "a", date: "2026-10-15", subject: "feat(table): add a Table component (#131)" },
        { sha: "b", date: "2026-10-14", subject: "chore(figma): mirror Table (#141)" },
      ],
    })
    expect(ids(r)).toEqual(["D2"])
    expect(r.findings[0].message).toContain("#131")
    expect(r.findings[0].message).not.toContain("#141") // chore is not releasable
  })

  it("D2: a PR named only in an internal comment counts as recorded", () => {
    const changelog = RELEASED.replace(
      "Nothing yet.",
      "Nothing yet.\n\n<!-- internal: #134 — CI runner pin -->"
    )
    const r = checkReleaseDrift({
      ...base,
      changelog,
      commits: [{ sha: "a", date: "2026-10-15", subject: "fix(ci): pin to ubuntu-24.04 (#134)" }],
    })
    expect(r.findings).toEqual([])
  })

  it("D2: a mention under the already-tagged section does not count", () => {
    const r = checkReleaseDrift({
      ...base,
      commits: [{ sha: "a", date: "2026-10-15", subject: "fix(x): late fix (#117)" }],
    })
    expect(ids(r)).toEqual(["D2"])
  })

  it("D2: the PR under test claims its own unnumbered branch commits", () => {
    const r = checkReleaseDrift({
      ...base,
      currentPr: 145,
      commits: [{ sha: "a", date: "2026-10-15", subject: "feat(release): add a gate" }],
    })
    expect(r.findings[0].message).toContain("#145")
  })

  it("D2: a merge commit is classified by the commits it brought in", () => {
    const r = checkReleaseDrift({
      ...base,
      commits: [
        {
          sha: "m",
          date: "2026-10-15",
          subject: "Merge pull request #144 from owner/branch",
          types: ["chore", "fix"],
        },
      ],
    })
    expect(r.findings[0].message).toContain("#144")
  })

  it("D3: recorded work that has waited past the ceiling is a release owed", () => {
    const changelog = RELEASED.replace("Nothing yet.", "- Table. (#131)")
    const r = checkReleaseDrift({
      ...base,
      changelog,
      today: "2026-12-15",
      commits: [{ sha: "a", date: "2026-10-15", subject: "feat(table): add Table (#131)" }],
    })
    expect(ids(r)).toEqual(["D3"])
    expect(r.findings[0].message).toMatch(/waited 61 days since v0\.5\.0 \(ceiling 30\)/)
  })

  it("D3: not raised while a release is being cut (version moved past the tag)", () => {
    const changelog = RELEASED.replace("## [0.5.0]", "## [0.6.0] - 2026-12-15\n\n- Table. (#131)\n\n## [0.5.0]")
    const r = checkReleaseDrift({
      ...base,
      changelog,
      version: "0.6.0",
      starterRange: "^0.6.0",
      today: "2026-12-15",
      commits: [{ sha: "a", date: "2026-10-15", subject: "feat(table): add Table (#131)" }],
    })
    expect(r.findings).toEqual([])
  })

  it("D1: a version bump with no changelog section", () => {
    const r = checkReleaseDrift({ ...base, version: "0.6.0", starterRange: "^0.6.0" })
    expect(ids(r)).toEqual(["D1"])
    expect(r.findings[0].message).toContain('"## [0.6.0]"')
  })

  it("D4: the starter left on the previous minor", () => {
    const changelog = RELEASED.replace("## [0.5.0]", "## [0.6.0] - 2026-12-15\n\n## [0.5.0]")
    const r = checkReleaseDrift({ ...base, changelog, version: "0.6.0", starterRange: "^0.5.0" })
    expect(ids(r)).toEqual(["D4"])
    expect(r.findings[0].message).toBe("examples/starter pins ^0.5.0, which does not resolve to 0.6.0")
  })
})

describe("checkReleaseDrift D5", () => {
  const cut = RELEASED.replace("## [0.5.0]", "## [0.6.0] - 2026-12-15\n\n## [0.5.0]")
  it("D5: a merged bump nobody tagged is a release that never published", () => {
    const r = checkReleaseDrift({
      ...base,
      changelog: cut,
      version: "0.6.0",
      starterRange: "^0.6.0",
      versionSince: "2026-12-15",
      today: "2026-12-29",
    })
    expect(ids(r)).toEqual(["D5"])
    expect(r.findings[0].message).toMatch(/said 0\.6\.0 for 14 days but the newest tag is v0\.5\.0/)
  })
  it("D5: quiet inside the week a release is being cut", () => {
    const r = checkReleaseDrift({
      ...base,
      changelog: cut,
      version: "0.6.0",
      starterRange: "^0.6.0",
      versionSince: "2026-12-15",
      today: "2026-12-18",
    })
    expect(r.findings).toEqual([])
  })
})

describe("caretCovers", () => {
  it("pins the minor on 0.x", () => {
    expect(caretCovers("^0.5.0", "0.5.3")).toBe(true)
    expect(caretCovers("^0.5.0", "0.6.0")).toBe(false)
  })
  it("pins the major from 1.0", () => {
    expect(caretCovers("^1.2.0", "1.9.0")).toBe(true)
    expect(caretCovers("^1.2.0", "2.0.0")).toBe(false)
  })
  it("fails an unrecognised range instead of passing it unread", () => {
    expect(caretCovers("file:../mvds", "0.6.0")).toBe(false)
  })
})

describe("parseSubject", () => {
  it("reads the type and the squash PR number", () => {
    expect(parseSubject("fix(tokens): darken muted-foreground (#142)")).toEqual({ type: "fix", pr: 142 })
  })
  it("reads a merge commit's PR number", () => {
    expect(parseSubject("Merge pull request #144 from a/b")).toEqual({ type: null, pr: 144 })
  })
})
