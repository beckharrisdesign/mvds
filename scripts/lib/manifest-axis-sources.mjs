// Code truth for a manifest axis, as pure functions over the component SOURCE
// text (openspec: add-table-component, tasks 3.8). check-figma-manifest.mjs
// used to hold `propUnionOptions` inline, where the only way to exercise it was
// to plant a prop in the repo; it lives here so a case can feed it text.
//
//   prop-union   — `size?: "a" | "b"`  → ["a", "b"]
//   prop-boolean — `striped?: boolean` → ["false", "true"]  (Figma variant
//                  options are strings; "false" first so it is the default)
//
// The boolean kind exists because Table's `striped` prop is a boolean, and
// prop-union cannot see it: its regex wants quoted members and throws
// "not found" on `boolean`, which read as "the prop does not exist".

export function propUnionOptions(src, prop, ctx) {
  const m = new RegExp(`\\b${prop}\\?\\s*:\\s*((?:"[^"]+"\\s*\\|\\s*)*"[^"]+")`).exec(src)
  if (!m) throw new Error(`${ctx}: prop union "${prop}?:" not found`)
  return [...m[1].matchAll(/"([^"]+)"/g)].map((q) => q[1])
}

export function propBooleanOptions(src, prop, ctx) {
  if (!new RegExp(`\\b${prop}\\?\\s*:\\s*boolean\\b`).test(src))
    throw new Error(`${ctx}: boolean prop "${prop}?: boolean" not found`)
  return ["false", "true"]
}

// --- balanced-brace slicing (string- and comment-aware) ------------------------
// Returns the inner text of the {...} starting at openIdx, or null if unbalanced.
export function sliceBalanced(src, openIdx) {
  let depth = 0
  for (let i = openIdx; i < src.length; i++) {
    const c = src[i]
    if (c === '"' || c === "'" || c === "`") {
      i++
      while (i < src.length && src[i] !== c) {
        if (src[i] === "\\") i++
        i++
      }
      continue
    }
    if (c === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++
      continue
    }
    if (c === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i)
      if (end === -1) return null // unterminated block comment — fail fast, never loop
      i = end + 1
      continue
    }
    if (c === "{") depth++
    else if (c === "}") {
      depth--
      if (depth === 0) return src.slice(openIdx + 1, i)
    }
  }
  return null
}

// Top-level keys of an object literal's inner text (depth-aware, quoted or bare).
export function objectKeys(inner) {
  const keys = []
  let depth = 0
  let expectKey = true
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i]
    if (c === '"' || c === "'" || c === "`") {
      const start = ++i
      while (i < inner.length && inner[i] !== c) {
        if (inner[i] === "\\") i++
        i++
      }
      if (depth === 0 && expectKey) {
        let k = i + 1
        while (k < inner.length && /\s/.test(inner[k])) k++
        if (inner[k] === ":") {
          keys.push(inner.slice(start, i))
          expectKey = false
        }
      }
      continue
    }
    if (c === "/" && inner[i + 1] === "/") {
      while (i < inner.length && inner[i] !== "\n") i++
      continue
    }
    if (c === "/" && inner[i + 1] === "*") {
      const end = inner.indexOf("*/", i)
      if (end === -1) break // unterminated block comment — bail with what we have
      i = end + 1
      continue
    }
    if (c === "{" || c === "(" || c === "[") depth++
    else if (c === "}" || c === ")" || c === "]") depth--
    else if (c === "," && depth === 0) expectKey = true
    else if (depth === 0 && expectKey && /[A-Za-z_$]/.test(c)) {
      let j = i
      while (j < inner.length && /[\w$]/.test(inner[j])) j++
      let k = j
      while (k < inner.length && /\s/.test(inner[k])) k++
      if (inner[k] === ":") {
        keys.push(inner.slice(i, j))
        expectKey = false
      }
      i = j - 1
    }
  }
  return keys
}

// --- cva ------------------------------------------------------------------------
/** The inner text of one variants axis in a cva() call. */
function cvaAxisInner(src, exportName, axis, ctx) {
  const callIdx = src.search(new RegExp(`\\b${exportName}\\s*=\\s*cva\\s*\\(`))
  if (callIdx === -1) throw new Error(`${ctx}: cva export "${exportName}" not found`)
  const variantsMatch = /\bvariants\s*:\s*\{/.exec(src.slice(callIdx))
  if (!variantsMatch) throw new Error(`${ctx}: no variants block in "${exportName}"`)
  const variantsOpen = callIdx + variantsMatch.index + variantsMatch[0].length - 1
  const variantsInner = sliceBalanced(src, variantsOpen)
  if (variantsInner === null) throw new Error(`${ctx}: unbalanced variants block`)
  const axisMatch = new RegExp(`(?:^|[\\s{,])(?:"${axis}"|'${axis}'|${axis})\\s*:\\s*\\{`).exec(variantsInner)
  if (!axisMatch) throw new Error(`${ctx}: axis "${axis}" not found in "${exportName}"`)
  const axisOpen = axisMatch.index + axisMatch[0].length - 1
  const axisInner = sliceBalanced(variantsInner, axisOpen)
  if (axisInner === null) throw new Error(`${ctx}: unbalanced axis "${axis}" block`)
  return axisInner
}

export function cvaAxisOptions(src, exportName, axis, ctx) {
  return objectKeys(cvaAxisInner(src, exportName, axis, ctx))
}

/** { option: class string } for one axis. Throws on a value it cannot read. */
export function cvaOptionClasses(src, exportName, axis, ctx) {
  const inner = cvaAxisInner(src, exportName, axis, ctx)
  return Object.fromEntries(
    objectKeys(inner).map((key) => {
      const m = new RegExp(`(?:^|[\\s,{])(?:"${key}"|'${key}'|${key})\\s*:\\s*(["'\`])([\\s\\S]*?)\\1`).exec(inner)
      if (!m) throw new Error(`${ctx}: ${axis}.${key} is not a plain class string`)
      return [key, m[2]]
    })
  )
}

/** The base class string — cva()'s first argument, past any leading comments. */
export function cvaBaseClasses(src, exportName, ctx) {
  const m = new RegExp(`\\b${exportName}\\s*=\\s*cva\\s*\\((?:\\s|//[^\\n]*\\n|/\\*[\\s\\S]*?\\*/)*(["'\`])([\\s\\S]*?)\\1`).exec(src)
  if (!m) throw new Error(`${ctx}: "${exportName}" has no plain base class string`)
  return m[2]
}
