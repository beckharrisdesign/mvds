#!/usr/bin/env node
// mvds-check: the component usage check, for apps that install MVDS.
//
//   mvds-check app components            fail if any use breaks a rule
//   mvds-check app components --report   list the same findings, but succeed
//
// It reads the rules shipped beside it (component-usage.json), so they always
// match the installed components. Built into dist-lib/ by tsup.config.ts.
//
// Exit codes: 0 = clean, or --report. 1 = findings. 2 = the check couldn't run
// (bad arguments, unreadable rules, a crash), with or without --report.
import { readFileSync, statSync } from "node:fs"
import { dirname, join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { checkUsage, formatFinding } from "./lib/component-usage.mjs"
import { codeFiles, diskHost } from "./lib/usage-host.mjs"

const USAGE = "Usage: mvds-check <folder…> [--report]"

class CannotRun extends Error {}

function readRules() {
  const path = join(dirname(fileURLToPath(import.meta.url)), "component-usage.json")
  let rules
  try {
    rules = JSON.parse(readFileSync(path, "utf8"))
  } catch (e) {
    throw new CannotRun(`Can't read the usage rules at ${path}: ${e.message}`)
  }
  if (!rules?.mvds || !Object.values(rules.components ?? {}).some((c) => c.rules?.length)) {
    throw new CannotRun(`${path} has no usage rules in it. Reinstall @beckharrisdesign/mvds.`)
  }
  return rules
}

function main(argv) {
  const report = argv.includes("--report")
  const flags = argv.filter((a) => a.startsWith("-") && a !== "--report")
  const folders = argv.filter((a) => !a.startsWith("-"))
  if (flags.length) throw new CannotRun(`Unknown option ${flags.join(", ")}.\n${USAGE}`)
  if (!folders.length) throw new CannotRun(`Name at least one folder to check.\n${USAGE}`)

  // Absolute paths, so a tsconfig or package.json above this folder still counts.
  const posix = (p) => p.split(sep).join("/")
  const cwd = posix(process.cwd())
  const files = new Set()
  for (const folder of folders) {
    const path = resolve(folder)
    if (!statSync(path, { throwIfNoEntry: false })?.isDirectory()) throw new CannotRun(`${folder} isn't a folder.\n${USAGE}`)
    for (const f of codeFiles("/", posix(path))) files.add(f)
  }

  if (!files.size) throw new CannotRun(`No code files in ${folders.join(", ")}.\n${USAGE}`)

  const { mvds, components } = readRules()
  const { uses, findings } = checkUsage({ host: diskHost("/"), files: [...files], usage: components })
  const tally = `${uses} component uses checked in ${files.size} files against MVDS ${mvds}`
  if (!findings.length) {
    console.log(`✓ ${tally}.`)
    return 0
  }
  for (const f of findings) console.log(formatFinding(f).replaceAll(`${cwd}/`, "") + "\n")
  console.log(`${report ? "⚠" : "✗"} ${findings.length} to look at. ${tally}.${report ? " Report only, so this passes." : ""}`)
  return report ? 0 : 1
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (e) {
  console.error(e instanceof CannotRun ? `mvds-check couldn't run. ${e.message}` : `mvds-check crashed: ${e.stack}`)
  process.exitCode = 2
}
