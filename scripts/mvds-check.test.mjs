// The one path verify:consumer can't reach: the package installed, its rules
// unreadable. Report mode must not turn that into a pass.
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { expect, it } from "vitest"

const run = (...args) => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL("./mvds-check.mjs", import.meta.url)), ...args], {
    cwd: fileURLToPath(new URL(".", import.meta.url)),
    encoding: "utf8",
  })
  return { code: r.status, said: r.stderr }
}

it.each([[], ["--report"]])("unreadable rules fail in both modes %j", (...mode) => {
  // Run from source, there is no component-usage.json beside it.
  const r = run("lib", ...mode)
  expect(r.said).toMatch(/couldn't run\. Can't read the usage rules at .*component-usage\.json/)
  expect(r.code).toBe(2)
})

it("bad arguments fail in report mode too", () => {
  expect(run("--report").said).toMatch(/Name at least one folder/)
  expect(run("lib", "--reprot", "--report").said).toMatch(/Unknown option --reprot/)
})
