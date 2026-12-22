// figma/change-file-setup.js carries its own component list, because Figma can't
// list another file's components. These cases keep that list equal to what the
// lock says MVDS Core holds, so a new component can't be left out of new files.
import { test } from "vitest"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8")

/** Compares the setup script's rows with the lock's components and text styles. */
export function setupDrift(source, lock) {
  const block = (name, close) => source.split(`const ${name} = `)[1].split(`\n${close}`)[0]
  const components = [...block("COMPONENTS", "]").matchAll(/name: "([^"]+)"/g)].map((m) => m[1])
  const styles = [...block("TEXT_STYLES", "}").matchAll(/^\s+"?([\w ]+?)"?: "/gm)].map((m) => `Type/${m[1]}`)
  const diff = (kind, have, want) => [
    ...want.filter((n) => !have.includes(n)).map((n) => `${kind} ${n} is in MVDS Core but not in the setup script`),
    ...have.filter((n) => !want.includes(n)).map((n) => `${kind} ${n} is in the setup script but not in MVDS Core`),
  ]
  return [
    ...diff("component", components, Object.keys(lock.components)),
    ...diff("text style", styles, Object.keys(lock.typography.textStyles).filter((k) => k.startsWith("Type/"))),
  ]
}

const source = read("figma/change-file-setup.js")
const lock = JSON.parse(read("figma/figma.lock.json"))

test("the setup script covers everything the lock records", () => {
  assert.deepEqual(setupDrift(source, lock), [])
})

test("a component added to MVDS Core but not the script is reported", () => {
  const grown = { ...lock, components: { ...lock.components, Tabs: {} } }
  assert.deepEqual(setupDrift(source, grown), ["component Tabs is in MVDS Core but not in the setup script"])
})

test("a row the lock no longer has is reported", () => {
  const { Badge: _gone, ...components } = lock.components
  assert.deepEqual(setupDrift(source, { ...lock, components }), [
    "component Badge is in the setup script but not in MVDS Core",
  ])
})

test("a missing text style is reported", () => {
  const cut = source.replace(/\n {2}Caption: "[^"]+",/, "")
  assert.deepEqual(setupDrift(cut, lock), ["text style Type/Caption is in MVDS Core but not in the setup script"])
})
