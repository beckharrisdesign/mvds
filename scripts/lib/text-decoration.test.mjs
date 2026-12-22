// Each case is the drift the gate was written for: Button's link underline
// disagreeing between code, manifest and MVDS Core with check:figma green.
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import buttonManifest from "../../src/components/ui/button.manifest.mjs"
import { figmaManifests as manifests } from "../../components.config.mjs"
import { checkCodeDecorations, checkRecordedDecorations, restDecoration } from "./text-decoration.mjs"

const button = buttonManifest.figma
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8")
const src = read("src/components/ui/button.tsx")
const lock = JSON.parse(read("figma/figma.lock.json"))
const UNDERLINE = { line: "UNDERLINE", offset: 4 }

const code = (over = {}) => {
  const errors = []
  checkCodeDecorations(errors, { manifest: button, src, ...over })
  return errors.map((e) => e.message)
}
const recorded = (mutate = () => {}) => {
  const copy = structuredClone(lock)
  mutate(copy)
  const errors = []
  checkRecordedDecorations(errors, { manifests, lock: copy })
  return errors.map((e) => e.message)
}
const withLink = (textDecoration) => {
  const m = structuredClone(button)
  m.perOption.variant.link.textDecoration = textDecoration
  return m
}

describe("restDecoration", () => {
  it("ignores state-prefixed underlines and offsets with no line", () => {
    expect(restDecoration("text-primary underline-offset-4 hover:underline")).toBeNull()
    expect(restDecoration("underline underline-offset-4 hover:decoration-2")).toEqual(UNDERLINE)
    expect(restDecoration("underline no-underline")).toBeNull()
  })
})

describe("checkCodeDecorations", () => {
  it("passes against the repo as it stands", () => {
    for (const m of manifests) expect(code({ manifest: m, src: read(m.code.file) })).toEqual([])
  })

  it("D1: catches code going back to a hover-only underline", () => {
    const old = src.replace("underline underline-offset-4 hover:decoration-2", "underline-offset-4 hover:underline")
    expect(old).not.toBe(src)
    const said = code({ src: old })
    expect(said).toHaveLength(1)
    expect(said[0]).toMatch(/^D1: variant\.link is decorated "none" at rest/)
  })

  it("D1: catches a manifest that forgot the underline, or has the wrong offset", () => {
    expect(code({ manifest: withLink(undefined) })[0]).toMatch(/D1: variant\.link.*"none" in the manifest/)
    expect(code({ manifest: withLink({ line: "UNDERLINE", offset: 2 }) })[0]).toMatch(/offset 4px.*offset 2px/)
  })

  it("D1: catches an underline added to the cva base", () => {
    expect(code({ src: src.replace('"group/button ', '"group/button underline ') })[0]).toMatch(/^D1: base/)
  })

  it("D1: reports a class value it cannot read instead of skipping it", () => {
    const array = src.replace(/link: ("text-primary[^"]*")/, "link: [$1]")
    expect(array).not.toBe(src)
    expect(code({ src: array })[0]).toMatch(/D1: .*variant\.link is not a plain class string/)
  })

  it("D0: rejects a declaration outside the vocabulary", () => {
    expect(code({ manifest: withLink("UNDERLINE") })[0]).toMatch(/^D0: variant\.link/)
  })
})

describe("checkRecordedDecorations", () => {
  const label = "variant=link, size=sm, state=default"

  it("passes against the repo as it stands", () => {
    expect(recorded()).toEqual([])
  })

  it("D2: catches the state Core was in on 2026-12-22 — sm labels not underlined", () => {
    const said = recorded((l) => {
      delete l.textDecoration.components.Button[label]
      delete l.textDecoration.components.Button["variant=link, size=sm, state=disabled"]
    })
    expect(said).toHaveLength(2)
    expect(said[0]).toContain(`"${label}" was "none" in Figma`)
  })

  it("D2: catches an underline Figma has and the manifest does not", () => {
    const said = recorded((l) => {
      l.textDecoration.components.Badge["variant=default"] = UNDERLINE
    })
    expect(said).toHaveLength(1)
    expect(said[0]).toMatch(/^D2: "variant=default" was "UNDERLINE offset 4px"/)
  })

  it("D3: treats a missing reading as unverified, not as undecorated", () => {
    expect(recorded((l) => delete l.textDecoration)).toHaveLength(manifests.length)
  })
})
