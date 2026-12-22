// The `usage` sections themselves: gathered into one table for the check and the
// package, and held to the components they describe.
import { manifestPathFor } from "./component-census.mjs"

/** Every manifest's `usage`, as component name → { rules } or { none }. */
export function gatherUsage(components) {
  const out = {}
  for (const manifest of Object.values(components)) {
    for (const { component, ...entry } of manifest.usage ?? []) out[component] = entry
  }
  return out
}

/** What ships as component-usage.json: the rules and the version they describe. */
export const usageFile = (components, version) => ({ mvds: version, components: gatherUsage(components) })

const RULE_KEYS = new Set(["inside", "parts", "props", "when", "reason", "fix"])
const PROPS_KEYS = new Set(["disallow", "allow"])

/**
 * @param {Record<string, any>} components  component file → manifest
 * @param {Record<string, { file: string, props: Set<string> }>} api  what the code exports
 * @returns {{ errors: { file: string, message: string }[], classified: number, withRules: number }}
 */
export function checkUsageManifests(components, api) {
  const errors = []
  const seen = new Map()
  let withRules = 0
  for (const [file, manifest] of Object.entries(components)) {
    const path = manifestPathFor(file)
    const fail = (message) => errors.push({ file: path, message })
    for (const entry of manifest.usage ?? []) {
      const { component, rules, none } = entry
      if (seen.has(component)) fail(`${component} already has usage in ${seen.get(component)} → keep one`)
      seen.set(component, path)
      if (!api[component]) {
        fail(`${component} isn't exported from src/index.ts → rename or remove its usage entry`)
        continue
      }
      if (api[component].file !== file) fail(`${component} lives in ${api[component].file} → move its usage entry there`)
      if (rules && none) fail(`${component} has both rules and a reason for having none → keep one`)
      if (!rules) {
        if (!none?.trim()) fail(`${component} has no rules and no reason → add \`rules\`, or say why not in \`none\``)
        continue
      }
      if (!rules.length) fail(`${component} has an empty rule list → add a rule, or say why not in \`none\``)
      withRules++
      const needProp = (owner, prop) => {
        if (!api[owner].props.has(prop)) fail(`${component}'s rule names ${owner}'s prop \`${prop}\`, which doesn't exist → update the rule`)
      }
      rules.forEach((rule, i) => {
        const name = `${component} rule ${i + 1}`
        const unknown = [
          ...Object.keys(rule).filter((k) => !RULE_KEYS.has(k)),
          ...Object.keys(rule.props ?? {}).filter((k) => !PROPS_KEYS.has(k)).map((k) => `props.${k}`),
        ]
        if (unknown.length) fail(`${name} has a field the check doesn't know: ${unknown.join(", ")} → fix the spelling`)
        const { disallow = [], allow = {} } = rule.props ?? {}
        const allowed = Object.entries(allow)
        if (!rule.inside?.length && !rule.parts?.length && !disallow.length && !allowed.length) {
          fail(`${name} doesn't ask for anything → give it \`inside\`, \`parts\` or \`props\``)
        }
        if (!rule.reason?.trim() || !rule.fix?.trim()) fail(`${name} needs a reason and a fix → they are what the failure prints`)
        for (const other of [...(rule.inside ?? []), ...(rule.parts ?? [])]) {
          if (!api[other]) fail(`${component}'s rule names ${other}, which src/index.ts doesn't export → update the rule`)
        }
        for (const prop of [...disallow, ...allowed.map(([p]) => p), ...Object.keys(rule.when ?? {})]) needProp(component, prop)
        for (const [prop, values] of allowed) {
          if (!Array.isArray(values) || !values.length) fail(`${name} allows no values for \`${prop}\` → list them`)
        }
      })
    }
  }
  for (const [component, { file }] of Object.entries(api)) {
    if (seen.has(component)) continue
    errors.push({
      file: manifestPathFor(file),
      message:
        `${component} is exported with no usage rules and no reason for having none.\n` +
        `      → add { component: "${component}", rules: [{ inside | parts | props, reason, fix }] } to \`usage\`\n` +
        `      → or { component: "${component}", none: "why it needs none" }`,
    })
  }
  return { errors, classified: Object.keys(api).filter((c) => seen.has(c)).length, withRules }
}
