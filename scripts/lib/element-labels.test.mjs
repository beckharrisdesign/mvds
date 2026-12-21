// Proof for the count-label gate: the shipped bug, fed back in, must fail.

import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

import { checkElementLabels } from "./element-labels.mjs"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..")
const snapshot = JSON.parse(
  readFileSync(join(ROOT, "src/generated/manifest-snapshot.json"), "utf8")
)

const card = (label, count) => ({
  id: "principles",
  lists: [{ label: null, items: Array.from({ length: count }, (_, i) => `p${i}`) }],
  action: { label, kind: "anchor", anchor: "principles" },
})

describe("checkElementLabels", () => {
  it("passes the committed snapshot, whose label states the principle count", () => {
    expect(checkElementLabels(snapshot.elements)).toEqual([])
    const { action } = snapshot.elements.find((e) => e.id === "principles")
    expect(action.label).toBe(`All ${snapshot.principles.length} with sources`)
  })

  it("L1: fails the shipped bug — \"All 20\" on a card listing 24", () => {
    const problems = checkElementLabels([card("All 20 with sources", 24)])
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatch(/L1.*principles.*All 20 with sources.*lists 24/)
  })

  it("L1: counts every list on the card, not just the first", () => {
    const split = card("All 5 with sources", 3)
    split.lists.push({ label: "More", items: ["a", "b"] })
    expect(checkElementLabels([split])).toEqual([])
  })

  it("L1: ignores a label that states no number", () => {
    expect(checkElementLabels([card("src/index.css", 24)])).toEqual([])
  })
})
