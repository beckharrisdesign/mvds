// A rule is only as good as the names in it. Each case is a manifest that reads
// fine and no longer describes the code, or never did.
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { components } from "../../components.config.mjs"
import { componentApi } from "./component-api.mjs"
import { checkUsageManifests, gatherUsage } from "./usage-manifests.mjs"

const ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "")
const A = "src/components/ui/a.tsx"
const api = {
  Tabs: { file: A, props: new Set(["value", "onClick"]) },
  Tab: { file: A, props: new Set(["asChild"]) },
}
const rule = { parts: ["Tab"], reason: "r", fix: "f" }
const check = (usage, over = api) => checkUsageManifests({ [A]: { usage } }, over)
const said = (usage) => check(usage).errors.map((e) => `${e.file}: ${e.message}`).join("\n")
const tab = { component: "Tab", none: "alone" }

describe("checkUsageManifests", () => {
  it("passes rules or a reason, and counts both", () => {
    expect(check([{ component: "Tabs", rules: [rule] }, tab])).toEqual({ errors: [], classified: 2, withRules: 1 })
  })

  it("fails an exported component with neither, and says both ways to settle it", () => {
    const text = said([tab])
    expect(text).toMatch(/a\.manifest\.mjs: Tabs is exported with no usage rules/)
    expect(text).toMatch(/rules: \[/)
    expect(text).toMatch(/none: "why/)
    expect(said([{ component: "Tabs" }, tab])).toMatch(/Tabs has no rules and no reason/)
    expect(said([{ component: "Tabs", rules: [] }, tab])).toMatch(/empty rule list/)
  })

  it.each([
    [{ parts: ["TabItem"] }, /Tabs's rule names TabItem, which src\/index\.ts doesn't export/],
    [{ inside: ["Group"] }, /names Group/],
    [{ props: { disallow: ["onPress"] } }, /prop `onPress`, which doesn't exist/],
    [{ props: { allow: { kind: ["a"] } } }, /prop `kind`/],
    [{ parts: ["Tab"], when: { asChild: false } }, /prop `asChild`/],
    [{ insde: ["Tab"] }, /doesn't know: insde[^]*doesn't ask for anything/],
    [{ props: { forbid: ["value"] } }, /doesn't know: props\.forbid/],
    [{ props: { allow: { value: [] } } }, /allows no values/],
    [{ parts: ["Tab"], fix: "" }, /needs a reason and a fix/],
  ])("names the manifest and what's stale in %j", (broken, expected) => {
    const text = said([{ component: "Tabs", rules: [{ reason: "r", fix: "f", ...broken }] }, tab])
    expect(text).toMatch(expected)
    expect(text).toMatch(/^src\/components\/ui\/a\.manifest\.mjs/)
  })

  it("fails an entry for a component that is gone, moved or listed twice", () => {
    expect(said([{ component: "Tabs", rules: [rule] }, tab, { component: "Old", none: "x" }])).toMatch(/Old isn't exported/)
    expect(said([{ component: "Tabs", rules: [rule] }, tab, tab])).toMatch(/Tab already has usage/)
    const moved = { ...api, Tab: { file: "src/components/ui/b.tsx", props: new Set() } }
    expect(check([{ component: "Tabs", rules: [rule] }, tab], moved).errors[0].message).toMatch(/lives in src\/components\/ui\/b\.tsx/)
  })
})

describe("against the real components", () => {
  const real = componentApi(ROOT)

  it("reads props from the types, not from names that happen to match", () => {
    expect(real.Grid.props.has("cols")).toBe(true)
    expect(real.Stack.props.has("cols")).toBe(false) // an HTML attribute, but not of a div
    expect(real.Card.props.has("onClick")).toBe(true)
    expect(real.Col.file).toBe("src/components/layout/grid-item.tsx")
  })

  it("Grid's limits are the classes src/index.css generates", () => {
    const css = readFileSync(`${ROOT}/src/index.css`, "utf8")
    const usage = gatherUsage(components)
    const allowed = (c) => Object.assign({}, ...usage[c].rules.map((r) => r.props?.allow))
    const generated = (utility) => {
      const [, from, to] = css.match(new RegExp(`@source inline\\("[^"]*${utility}-\\{(\\d+)\\.\\.(\\d+)\\}"`))
      return Array.from({ length: to - from + 1 }, (_, i) => Number(from) + i)
    }
    expect(allowed("Grid").cols).toEqual(generated("grid-cols"))
    for (const c of ["GridItem", "Col"]) {
      expect(allowed(c).span).toEqual(generated("col-span"))
      expect(allowed(c).start).toEqual(generated("col-start"))
    }
  })
})
