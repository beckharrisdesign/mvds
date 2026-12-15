// Proof for classifyUpstreamFetch. The first case is the exact input the weekly
// job saw every week from 2026-09-21: the hub answered, one watched file 404'd.
// Before this fix that was scored "unreachable" and the run went green.
import { describe, expect, it } from "vitest"
import { classifyUpstreamFetch, exitCodeFor } from "./upstream-drift.mjs"

const head = { ok: true, sha: "357c6e3" }

describe("classifyUpstreamFetch", () => {
  it("a watched file that 404s while HEAD answers is drift, not an outage", () => {
    const r = classifyUpstreamFetch({
      head,
      files: [
        { path: "openspec/schemas/experiment-hub-lite/schema.yaml", ok: true, text: "x" },
        { path: "skills/openspec-apply-change.md", ok: false, status: 404, error: "404 Not Found" },
      ],
    })
    expect(r.state).toBe("compared")
    expect(r.gone).toEqual(["skills/openspec-apply-change.md"])
    expect(r.fetched.map(([p]) => p)).toEqual(["openspec/schemas/experiment-hub-lite/schema.yaml"])
  })

  it("a hub HEAD that does not answer is unreachable", () => {
    const r = classifyUpstreamFetch({ head: { ok: false, status: 401, error: "401 Unauthorized" }, files: [] })
    expect(r).toEqual({ state: "unreachable", reason: "hub HEAD: 401 Unauthorized" })
  })

  it("a file that fails with anything but 404 is unreachable, never silently dropped", () => {
    const r = classifyUpstreamFetch({
      head,
      files: [{ path: "skills/prd-writer/SKILL.md", ok: false, status: 503, error: "503 Service Unavailable" }],
    })
    expect(r.state).toBe("unreachable")
    expect(r.reason).toContain("skills/prd-writer/SKILL.md")
  })

  it("everything fetched is a clean comparison", () => {
    const r = classifyUpstreamFetch({ head, files: [{ path: "a", ok: true, text: "x" }] })
    expect(r).toEqual({ state: "compared", head: "357c6e3", fetched: [["a", "x"]], gone: [] })
  })
})

describe("exitCodeFor", () => {
  it("the scheduled run turns red when it cannot see the hub", () => {
    expect(exitCodeFor({ state: "unreachable" }, { failUnreachable: true })).toBe(1)
  })
  it("PR-time stays warn-only", () => {
    expect(exitCodeFor({ state: "unreachable" }, { failUnreachable: false })).toBe(0)
  })
})
