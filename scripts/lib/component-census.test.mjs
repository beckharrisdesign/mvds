// Each case is a component slipping past the census: unlisted, unclassified, or
// judged once and changed since.
import { describe, expect, it } from "vitest"
import { checkFigmaCoverage, checkManifestList } from "./component-census.mjs"

const scope = { include: ["src/components/{ui,layout}/*.tsx"], exclude: ["src/**/*.stories.tsx"] }
const files = [
  "src/components/ui/a.tsx",
  "src/components/ui/a.stories.tsx",
  "src/components/ui/a.manifest.mjs",
  "src/components/layout/b.tsx",
  "src/components/layout/b.manifest.mjs",
  "src/components/site/hero.tsx",
]
const components = {
  "src/components/ui/a.tsx": { figma: { name: "A", code: { file: "src/components/ui/a.tsx" }, axes: [] } },
  "src/components/layout/b.tsx": { figma: { mirrored: false, reason: "arrangement", props: "className|gap" } },
}
const read = () => "export function B({ gap = 8, className, ...rest }) {}"
const coverage = (over = {}) => checkFigmaCoverage({ files, components, scope, read, ...over })
const list = (over = {}) => checkManifestList({ files, components, scope, ...over })

describe("checkManifestList", () => {
  it("passes when disk and list agree", () => expect(list()).toEqual([]))

  it("names a manifest nobody lists", () => {
    const { "src/components/layout/b.tsx": _b, ...rest } = components
    expect(list({ components: rest })).toEqual([
      expect.stringMatching(/layout\/b\.manifest\.mjs exists but isn't listed/),
    ])
  })

  it("names a listed manifest that doesn't exist", () => {
    expect(list({ files: files.filter((f) => f !== "src/components/ui/a.manifest.mjs") })).toEqual([
      expect.stringMatching(/ui\/a\.manifest\.mjs doesn't exist/),
    ])
  })

  it("names an entry for a file outside the scope", () => {
    const site = { ...components, "src/components/site/hero.tsx": {} }
    expect(list({ components: site }).join("\n")).toMatch(/site\/hero\.tsx, which isn't a component file/)
  })
})

describe("checkFigmaCoverage", () => {
  it("counts components from the files, stories left out", () => {
    expect(coverage()).toEqual({ errors: [], classified: 2, mirrored: 1, excluded: 1 })
  })

  it.each([
    ["no manifest", undefined],
    ["a manifest with no figma section", { usage: [] }],
  ])("fails a component with %s, and says both ways to settle it", (_, manifest) => {
    const r = coverage({ components: { ...components, "src/components/ui/a.tsx": manifest } })
    expect(r.classified).toBe(2)
    expect(r.errors).toHaveLength(1)
    expect(r.errors[0]).toMatch(/ui\/a\.tsx is neither mirrored nor excluded/)
    expect(r.errors[0]).toMatch(/describes the mirror/)
    expect(r.errors[0]).toMatch(/mirrored: false, reason, props/)
  })

  it("asks for a fresh judgment when an excluded component changes shape", () => {
    const r = coverage({ read: () => "export function B({ gap, tone, className }) {}" })
    expect(r.errors[0]).toMatch(/changed shape/)
    expect(r.errors[0]).toMatch(/recomputed: className\|gap\|tone/)
    expect(r.errors[0]).toMatch(/reason on record: "arrangement"/)
  })

  it("fails an exclusion with no reason, and a section that claims both", () => {
    const b = (figma) => coverage({ components: { ...components, "src/components/layout/b.tsx": { figma } } }).errors
    expect(b({ mirrored: false, reason: " ", props: "className|gap" })).toEqual([expect.stringMatching(/no reason/)])
    expect(b({ mirrored: false, reason: "x", props: "className|gap", axes: [] })).toEqual([
      expect.stringMatching(/BOTH mirrored/),
    ])
  })

  it("fails a manifest that describes another component's file", () => {
    const a = { figma: { name: "A", code: { file: "src/components/ui/other.tsx" }, axes: [] } }
    expect(coverage({ components: { ...components, "src/components/ui/a.tsx": a } }).errors[0]).toMatch(
      /describes src\/components\/ui\/other\.tsx/
    )
  })
})
