// Proof for evaluateTintPairs: the bug it was written for is a status color that
// clears AA on the page and fails on its own tint, with no gate measuring the
// tint. Each case reads what the function SAID — never an exit code.
import { describe, expect, it } from "vitest"
import { oklchStrToRgb, contrastRatio } from "../color.mjs"
import { compositeOver, evaluateTintPairs } from "./tint-contrast.mjs"

const base = { toRgb: oklchStrToRgb, contrast: contrastRatio }

describe("compositeOver", () => {
  it("lays a color at alpha over a surface, per channel", () => {
    const out = compositeOver({ r: 0, g: 0, b: 0 }, { r: 1, g: 1, b: 1 }, 0.1)
    expect(out.r).toBeCloseTo(0.9, 10)
    expect(out.g).toBeCloseTo(0.9, 10)
    expect(out.b).toBeCloseTo(0.9, 10)
  })

  it("refuses an alpha outside 0..1 (e.g. 10 meant as 10%)", () => {
    expect(() => compositeOver({ r: 0, g: 0, b: 0 }, { r: 1, g: 1, b: 1 }, 10)).toThrow(/alpha must be 0\.\.1/)
  })
})

describe("evaluateTintPairs", () => {
  // An amber that passes on white but not on its own 10% tint: the exact hole.
  const tokens = { background: "oklch(1 0 0)", amber: "oklch(0.56 0.14 62)" }
  const pair = { fg: "amber", tint: "amber", over: "background", alpha: { light: 0.1, dark: 0.15 } }

  it("fails a color that passes on the page but not on its own tint", () => {
    const solid = contrastRatio(oklchStrToRgb(tokens.amber), oklchStrToRgb(tokens.background))
    expect(solid).toBeGreaterThanOrEqual(4.5) // the opaque pair gate would pass this

    const r = evaluateTintPairs({ ...base, tokens, pairs: [pair], mode: "light" })
    expect(r.checked).toBe(1)
    expect(r.failures).toHaveLength(1)
    expect(r.failures[0]).toMatch(/^light: amber on amber\/0\.1 over background — 4\.\d\d:1 \(needs 4\.5:1\)$/)
  })

  it("passes the shipped light warning on its tint", () => {
    const r = evaluateTintPairs({
      ...base,
      tokens: { background: "oklch(1 0 0)", warning: "oklch(0.54 0.14 62)" },
      pairs: [{ fg: "warning", tint: "warning", over: "background", alpha: { light: 0.1 } }],
      mode: "light",
    })
    expect(r.failures).toEqual([])
    expect(r.results[0].ratio).toBeGreaterThan(4.5)
  })

  it("reports a pair that names a missing token instead of skipping it", () => {
    const r = evaluateTintPairs({ ...base, tokens, pairs: [{ ...pair, fg: "amberr" }], mode: "light" })
    expect(r.checked).toBe(0)
    expect(r.failures).toEqual(['light: tint pair "amberr on amber/0.1 over background" names missing token amberr'])
  })

  it("reports a pair with no alpha for the mode instead of skipping it", () => {
    const r = evaluateTintPairs({ ...base, tokens, pairs: [{ ...pair, alpha: { light: 0.1 } }], mode: "dark" })
    expect(r.failures).toEqual(['dark: tint pair "amber on amber over background" has no alpha for dark'])
  })
})
