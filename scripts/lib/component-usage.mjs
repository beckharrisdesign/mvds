// The component usage check: is every MVDS component used the way its manifest
// says? Pure over a host and a set of rules, so MVDS's own gate
// (check:principles) and the shipped `mvds-check` run the same code, and every
// rule can be broken in a test. (openspec: add-component-manifests)
//
// Three answers for a use that isn't right, because they need different fixes:
//   violation   it breaks the rule
//   unproven    the rule depends on something that can't be read from the code
//   unresolved  an import doesn't lead anywhere, so the component is unknown
// All three fail. Anything this file doesn't recognise must end as one of the
// last two: passing what it couldn't follow is the bug it exists to prevent.
//
// Why a component from another package never makes a use unproven: it can't
// contain an MVDS component unless it was handed one as a value (reported where
// that happens) or its package depends on MVDS (reported as unresolved).
import {
  PACKAGE, childNodes, createProject, isAlias, isCodeFile, isFunction, isReference, keyName, lookup, takenApart, unwrap,
} from "./usage-modules.mjs"

const OK = { ok: true }
const CYCLE = { ok: true, cycle: true }
const miss = (via) => ({ ok: false, via })
const unsure = (why, via) => ({ ok: null, why, via })

const isStoryFile = (f) => /\.stories\.[jt]sx?$/.test(f)
const line = (n) => n.loc.start.line
const at = (n) => ({ file: n.file, line: line(n) })
const where = (n) => `${n.file}:${line(n)}`
const list = (names) => names.join(" or ")
const MEMO = new Set(["memo", "forwardRef"])
// Calls whose effect on JSX is known. Anything else is a place it can't be followed.
const MUTATORS = new Set(["push", "unshift", "splice", "fill", "set", "add"])
const RUNS_CALLBACK = new Set(["map", "flatMap", "reduce", "from", "useMemo", "useCallback", "memo", "forwardRef"])
const PASSES_VALUE = new Set(["cloneElement", "createPortal", "concat", "flat", "filter", "slice", "toReversed", "toArray", "only", "map", "flatMap", "from"])
const KEEPS = new Set([...PASSES_VALUE, ...RUNS_CALLBACK, "join", "find", "at", "sort", "toSorted", "reverse", "toString", "toFixed", "toLocaleString", "toUpperCase", "toLowerCase", "trim", "replace"])
const LOOKS = new Set(["count", "isValidElement", "Boolean", "isArray"])
const PLAIN_PROPS = new Set(["className", "style", "id", "key", "ref", "value"])

const isCall = (n) => n?.type === "CallExpression" || n?.type === "OptionalCallExpression"
const isMember = (n) => n?.type === "MemberExpression" || n?.type === "OptionalMemberExpression"
const isObjectAssign = (n) => isCall(n) && n.callee.object?.name === "Object" && n.callee.property?.name === "assign"
/** A call that gives back the component it was given. */
const isWrapperCall = (n) => isCall(n) && (MEMO.has(calleeName(n)) || isObjectAssign(n))
const hasContent = (n) => !(n.type === "JSXText" && !n.value.trim())
const calleeName = (call) => {
  const c = unwrap(call.callee)
  return c?.type === "Identifier" ? c.name : c?.property?.name
}

/** Every answer must be yes. The first no wins, then the first unknown. */
function every(results) {
  let doubt = null
  let real = false
  for (const r of results) {
    if (r.ok === false) return r
    if (r.ok === null) doubt ??= r
    else if (!r.cycle) real = true
  }
  return doubt ?? (real ? OK : CYCLE)
}

/**
 * @param {{
 *   host: { read: (path: string) => string | null, isFile: (path: string) => boolean },
 *   files: string[],
 *   usage: Record<string, { rules?: any[], none?: string }>,
 *   library?: Record<string, unknown>,
 * }} input  `library` is set only inside MVDS, where components are imported by path.
 * @returns {{ uses: number, findings: Finding[] }}
 * @typedef {{ status: "violation"|"unproven"|"unresolved", file: string, line: number,
 *   component: string, message: string, reason?: string, detail?: string, fix: string, related?: {file: string, line: number} }} Finding
 */
export function checkUsage({ host, files, usage, library = {} }) {
  const project = createProject({ host, files, names: new Set(Object.keys(usage)), library })
  const { exportsMvds, resolveBinding, resolveMember, resolveName, resolveTag } = project
  const scanned = new Set(files)
  const mods = files.map((f) => project.load(f)).filter(Boolean)

  const findings = []
  let uses = 0

  // --- who refers to what ------------------------------------------------------
  const references = new Map() // binding → nodes that use it
  const passedAsValue = [] // MVDS components used other than as a tag
  const reassigned = new Set() // bindings set by a pattern, which isn't a reference
  const pushRef = (binding, node) => {
    if (!references.has(binding)) references.set(binding, [])
    references.get(binding).push(node)
  }
  // Resolving a name can load a file outside `files`, and a Map grows while it's
  // walked, so wrappers defined out there are indexed too. Only `files` report.
  for (const m of project.modules.values()) {
    if (!m) continue
    for (const id of m.identifiers) {
      if (!isReference(id)) continue
      let node = id
      const b = lookup(id, id.name)
      if (!b || b.typeOnly) continue
      // `const Tile = Card` is another name for the same thing, so its uses count
      // as Card's and this line isn't one.
      if (id.parent.type === "VariableDeclarator" && isAlias(id.parent)) continue
      let target = resolveBinding(b)
      // `UI.Option`: the member is the thing referred to.
      if (target.kind === "namespace") {
        node = id.parent
        const name = node.type === "JSXMemberExpression" || !node.computed ? node.property?.name : null
        if (!name) {
          if (takenApart(node)) continue // each name is followed where it's used
          const { kind, file, spec } = target.target
          if (scanned.has(m.file) && (kind === "mvds" || exportsMvds(file))) passedAsValue.push({ node: id, name: `everything in ${spec}` })
          continue
        }
        target = resolveMember(target, name)
      }
      if (target?.kind === "local") pushRef(target.binding, node)
      if (target?.kind === "mvds" && scanned.has(m.file) && !isTagName(node)) passedAsValue.push({ node, name: target.name })
    }
    for (const id of m.reassigned) {
      const b = lookup(id, id.name)
      if (b) reassigned.add(b)
    }
  }

  function isTagName(node) {
    return (node.parent.type === "JSXOpeningElement" && node.parent.name === node) || node.parent.type === "JSXClosingElement"
  }

  // --- what happens to a value ---------------------------------------------------
  /**
   * If `ref` is being written to, which keys and what with: `x = …`, `x.a = …`,
   * `x.push(…)`, `Object.assign(x, …)`. "*" is the whole value.
   */
  function writeOf(ref) {
    let n = ref
    const up = () => {
      while (n.parent && unwrap(n.parent) !== n.parent) n = n.parent
      return n.parent
    }
    let p = up()
    if (p.type === "AssignmentExpression" && p.left === n) return { keys: ["*"], values: [p.right] }
    if (p.type === "UpdateExpression") return { keys: ["*"], values: [] }
    if (isObjectAssign(p) && p.arguments[0] === n) {
      const given = p.arguments.slice(1)
      const plain = given.every((g) => g.type === "ObjectExpression" && g.properties.every((q) => q.type !== "SpreadElement" && keyName(q)))
      return { keys: plain ? given.flatMap((g) => g.properties.map(keyName)) : ["*"], values: given }
    }
    if (isCall(p) && p.callee.type === "Identifier" && p.arguments.includes(n)) {
      // `addClick(attrs)`, where addClick changes what it's given.
      const r = resolveName(p, p.callee.name)
      const fn = r.kind === "local" ? functionOf(r.binding) : null
      const index = p.arguments.indexOf(n)
      const param = [...(fn?.bindings?.values() ?? [])].find((b) => b.kind === "param" && b.index === index && b.path?.whole)
      const keys = param ? writesTo(param).flatMap((w) => w.keys) : []
      return keys.length ? { keys, values: [], argument: true } : null
    }
    const path = []
    while (isMember(p) && p.object === n) {
      path.push(p.computed ? "*" : p.property.name)
      n = p
      p = up()
    }
    if (!path.length) return null
    if (p.type === "AssignmentExpression" && p.left === n) return { keys: [path[0]], values: [p.right] }
    if (p.type === "UpdateExpression" || (p.type === "UnaryExpression" && p.operator === "delete")) return { keys: [path[0]], values: [] }
    if (isCall(p) && p.callee === n && MUTATORS.has(path.at(-1))) return { keys: [path.length > 1 ? path[0] : "*"], values: p.arguments }
    return null
  }
  const writeCache = new Map()
  function writesTo(binding) {
    if (!writeCache.has(binding)) {
      writeCache.set(binding, []) // a function that calls itself ends here
      const writes = (references.get(binding) ?? []).map(writeOf).filter(Boolean)
      writeCache.set(binding, reassigned.has(binding) ? [...writes, { keys: ["*"], values: [] }] : writes)
    }
    return writeCache.get(binding)
  }
  /** Is this name, or its key `key`, changed after it's declared? */
  const isWritten = (binding, key) => writesTo(binding).some((w) => !key || w.keys.includes("*") || w.keys.includes(key))

  /** Is this only looked at (`if (x)`, `x && …`, `x.length`, a hook's dependencies), not rendered? */
  function isTested(ref) {
    for (let n = ref, p = n.parent; p; n = p, p = n.parent) {
      if (unwrap(p) !== p) continue
      switch (p.type) {
        case "UnaryExpression":
        case "BinaryExpression":
        case "TemplateLiteral":
          return true
        case "IfStatement":
        case "WhileStatement":
          return p.test === n
        case "ConditionalExpression":
          if (p.test === n) return true
          break
        case "SwitchStatement":
          return p.discriminant === n
        case "LogicalExpression":
          if (p.operator === "&&" && p.left === n) return true
          break
        case "MemberExpression":
        case "OptionalMemberExpression":
          return p.object === n && p.property.name === "length"
        case "ArrayExpression":
          return isCall(p.parent) && p.parent.arguments[1] === p && /^use[A-Z]/.test(calleeName(p.parent) ?? "")
        case "CallExpression":
        case "OptionalCallExpression":
          return p.callee !== n && (LOOKS.has(calleeName(p)) || p.callee.object?.name === "console")
        default:
          return false
      }
    }
    return false
  }

  // --- stories -----------------------------------------------------------------
  // A story is rendered by Storybook, with its own `args` and no caller to trace.
  const storyCache = new Map()
  function storiesOf(file) {
    if (!isStoryFile(file)) return null
    if (storyCache.has(file)) return storyCache.get(file)
    const { program, exports } = project.load(file)
    const value = (e) => {
      if (e?.node) return { object: unwrap(e.node.declaration) }
      const binding = e?.local && program.bindings?.get(e.local)
      return binding?.kind === "variable" && binding.node.init ? { object: unwrap(binding.node.init), binding } : null
    }
    const stories = [...exports.named]
      .filter(([name]) => name !== "default")
      .map(([name, e]) => ({ name, ...value(e) }))
      // What's left could be a story object, or a call that makes one.
      .filter((s) => s.object && !isFunction(s.object) && !/Literal$|^(Class|Array|JSX|New|Template)/.test(s.object.type))
    const out = { meta: value(exports.named.get("default")), stories }
    storyCache.set(file, out)
    return out
  }
  /** One field of a story, following spreads: its own, else the file's default. */
  function storyField({ meta, story }, name) {
    const out = []
    for (const source of [story, meta]) {
      if (!source) continue
      const values =
        source.binding && isWritten(source.binding, name)
          ? [{ why: `${source.binding.name}.${name} is set after the story is declared` }]
          : spreadValues(source.object, name, new Set())
      out.push(...values.filter((v) => !v.absent))
      if (!values.some((v) => v.absent)) return out
    }
    return [...out, { absent: true }]
  }
  /** One arg of a story. Args merge key by key, so the file's fill in for the story's. */
  function storyArg({ meta, story }, name) {
    const out = []
    for (const source of [{ story }, { meta }]) {
      let missing = false
      for (const v of storyField(source, "args")) {
        if (v.absent) missing = true
        else if (!v.expr) out.push({ why: v.why ?? "can't see the story's args" })
        else {
          const values = spreadValues(v.expr, name, new Set())
          out.push(...values.filter((x) => !x.absent))
          missing ||= values.some((x) => x.absent)
        }
      }
      if (!missing) return out
    }
    return [...out, { absent: true }]
  }
  /** Every story whose `render` is this function, however it got there. */
  function storiesRendering(fn) {
    const s = storiesOf(fn.file)
    if (!s) return []
    return s.stories
      .map((story) => ({ ...s, story }))
      .filter((ctx) => storyField(ctx, "render").some((v) => v.expr && functionAt(v.expr) === fn))
  }
  const rendersItself = (ctx) => storyField(ctx, "render").some((v) => !v.expr)
  const atStoryTop = (ctx) =>
    storyField(ctx, "decorators").some((v) => !v.absent) ? unsure("a story decorator may be providing it") : miss()

  function functionAt(expr) {
    expr = unwrap(expr)
    if (isFunction(expr)) return expr
    if (expr?.type === "Identifier") {
      const r = resolveName(expr, expr.name)
      return r.kind === "local" ? functionOf(r.binding) : null
    }
    const [v, more] = isMember(expr) ? memberValues(expr, new Set()) : []
    return v?.expr && !more ? functionAt(v.expr) : null
  }
  /** The component an expression names: `Input`, `UI.Input`, `memo(Input)`. */
  function componentAt(expr) {
    expr = unwrap(expr)
    if (expr?.type === "Identifier") return resolveName(expr, expr.name)
    if (isMember(expr) && !expr.computed) {
      const object = componentAt(expr.object)
      return object ? resolveMember(object, expr.property.name) : null
    }
    return isCall(expr) && MEMO.has(calleeName(expr)) ? componentAt(expr.arguments[0]) : null
  }
  function storyComponent(ctx) {
    const [v, more] = storyField(ctx, "component")
    return v.expr && !more ? { ...componentAt(v.expr), expr: v.expr } : null
  }

  /**
   * For JSX kept in a story file's objects: the path of keys from the story or
   * meta object down to it, or null if it isn't in one.
   */
  function storyPath(node) {
    const s = storiesOf(node.file)
    if (!s) return null
    const keys = []
    for (let n = node; n; n = n.parent) {
      if (isFunction(n) && n !== node) return null
      if (n.type === "ObjectProperty") keys.unshift(keyName(n))
      if (n === s.meta?.object) return { ctxs: s.stories.map((story) => ({ ...s, story })), keys }
      const story = s.stories.find((x) => x.object === n)
      if (story) return { ctxs: [{ ...s, story }], keys }
    }
    return null
  }
  function insideStoryArgs({ ctxs, keys }, wanted) {
    if (keys[0] !== "args") return every(ctxs.map(atStoryTop))
    return every(
      ctxs.map((ctx) => {
        const c = keys.length === 2 && storyField(ctx, "render").every((v) => v.absent) ? storyComponent(ctx) : null
        if (c?.kind !== "mvds") return unsure("it's handed to the story in its args")
        return keys[1] === "children" && wanted.includes(c.name) ? OK : atStoryTop(ctx)
      })
    )
  }

  // --- functions, callers and slots ---------------------------------------------
  function functionOf(binding) {
    if (binding.kind === "function") return binding.node
    // Set to something else later, so which function it is can't be known. (Read
    // from the references directly: writesTo needs this function.)
    if (binding.kind === "variable" && !binding.constant && (references.get(binding) ?? []).some((r) => r.parent.type === "AssignmentExpression" && r.parent.left === r)) return null
    let n = binding.kind === "default" ? unwrap(binding.node.declaration) : binding.kind === "variable" && binding.path.whole ? unwrap(binding.node.init) : null
    for (let i = 0; i < 4 && isWrapperCall(n); i++) {
      n = unwrap(n.arguments[0])
      if (n?.type === "Identifier") {
        const r = resolveName(n, n.name)
        return r.kind === "local" && r.binding !== binding ? functionOf(r.binding) : null
      }
    }
    return isFunction(n) ? n : null
  }

  /** The declaration that owns a node: a function, a variable, a class or a default export. */
  function ownerOf(node) {
    if (node.type === "FunctionDeclaration" && node.id) return lookup(node.parent, node.id.name)
    if (node.type === "ClassDeclaration" && node.id) return lookup(node.parent, node.id.name)
    if (node.type === "VariableDeclarator") {
      return node.id.type === "Identifier" ? lookup(node, node.id.name) : { opaque: "it's kept in state or taken apart" }
    }
    if (node.type === "ExportDefaultDeclaration") return resolveDefault(node)
    return null
  }
  const resolveDefault = (node) => (node.binding ??= { name: "default", file: node.file, kind: "default", node })

  const isExported = (b) => {
    for (const e of project.load(b.file).exports.named.values()) if (e.local === b.name) return true
    return false
  }
  const isDefaultExport = (b) => b.kind === "default" || project.load(b.file).exports.named.get("default")?.local === b.name

  /**
   * Where a binding ends up being rendered.
   * @returns {({ node: any } | { story: any } | { unsure: string, node?: any })[]}
   */
  const siteCache = new Map()
  function sitesOf(binding) {
    if (siteCache.has(binding)) return siteCache.get(binding)
    const out = []
    siteCache.set(binding, out)
    const fn = functionOf(binding)
    const isComponent = !!fn || binding.kind === "class"
    const stories = fn ? storiesRendering(fn) : []
    out.push(...stories.map((story) => ({ story })))
    for (const ref of references.get(binding) ?? []) {
      const p = ref.parent
      if (isTagName(ref)) {
        if (p.type === "JSXOpeningElement") out.push({ node: p.parent, element: p.parent })
        continue
      }
      if (isCall(p) && p.callee === ref) {
        out.push({ node: p, call: p })
        continue
      }
      const top = topOfWrapper(ref)
      if (top) {
        out.push(...sitesOf(top))
        continue
      }
      const write = writeOf(ref)
      if ((write && !write.argument) || isTested(ref)) continue
      if (p.type === "ObjectProperty" && isStoryFile(ref.file)) {
        const path = storyPath(p)
        if (path && path.keys.length === 1) {
          if (path.keys[0] === "component") out.push(...path.ctxs.filter(rendersItself).map((story) => ({ story })))
          if (path.keys[0] === "component" || (path.keys[0] === "render" && stories.length)) continue
        }
        if (keyName(p) === "render" && stories.length) continue
      }
      if (isMember(p) && isComponent) continue // `Option.displayName`
      out.push(isComponent ? { node: ref, unsure: `${binding.name} is passed as a value at ${where(ref)}` } : { node: ref })
    }
    return out
  }
  /** `memo(Option)` → the binding that holds the result. */
  function topOfWrapper(ref) {
    let n = ref
    while (n.parent && isWrapperCall(n.parent) && n.parent.arguments[0] === n) n = n.parent
    if (n === ref) return null
    while (n.parent && unwrap(n.parent) !== n.parent) n = n.parent
    const owner = ownerOf(n.parent)
    return owner && !owner.opaque ? owner : null
  }

  /** What to say when nothing renders a binding. */
  function noSites(binding) {
    if (isDefaultExport(binding) || !isExported(binding) || isStoryFile(binding.file)) return miss()
    return unsure(`${binding.name} (${where(binding.node)}) is exported but never used in the files checked`)
  }

  /**
   * Where a local component renders the prop `name`: nodes to climb from, plus
   * { unsure } for each place the prop goes that can't be followed. Null if it's
   * never rendered, or the component can't be read.
   */
  const slotCache = new Map()
  function slotsOf(binding, name) {
    const fn = functionOf(binding)
    if (!fn) return null
    const key = `${name}\0${fn.file}\0${fn.start}`
    if (!slotCache.has(key)) slotCache.set(key, readSlots(fn, name))
    return slotCache.get(key)
  }
  function readSlots(fn, name) {
    const out = []
    const add = (refs) => out.push(...refs.filter((r) => !isTested(r) && !isPlainText(r)))
    for (const b of fn.bindings?.values() ?? []) {
      if (b.kind !== "param" || b.index !== 0) continue
      const refs = references.get(b) ?? []
      if (b.path.prop === name) add(refs)
      else if (b.path.whole || (b.path.rest && !b.path.rest.includes(name))) {
        for (const r of refs) {
          const p = r.parent
          if (p.type === "JSXSpreadAttribute") {
            if (!overridden(p, name)) out.push(p)
          } else if (isMember(p) && p.object === r) {
            if (p.computed) out.push({ unsure: `can't see which prop ${text(p)} is` })
            else if (p.property.name === name) add([p])
          } else if (p.type === "VariableDeclarator" && p.id.type === "ObjectPattern") {
            add(destructured(p, name))
          } else if (!isTested(r) && !(isCall(p) && /^use[A-Z]/.test(calleeName(p) ?? ""))) {
            out.push({ unsure: `can't see where ${text(p)} puts its ${name}` })
          }
        }
      }
    }
    return out.length ? out : null
  }
  /** `typeof children === "string" ? <p>{children}</p> : …`: it can't be a component there. */
  function isPlainText(ref) {
    for (let n = ref; n.parent && !isFunction(n.parent); n = n.parent) {
      const { type, test, consequent } = n.parent
      if ((type !== "ConditionalExpression" && type !== "IfStatement") || consequent !== n || test.type !== "BinaryExpression") continue
      const { left, operator, right } = test
      if (left.type === "UnaryExpression" && left.operator === "typeof" && operator.startsWith("==") && /^(string|number)$/.test(right.value ?? "")) {
        if (text(left.argument) === text(ref)) return true
      }
    }
    return false
  }
  /** Is a spread's `name` replaced by something written on the same tag? */
  function overridden(spread, name) {
    const opening = spread.parent
    if (name === "children" && opening.parent.children.some(hasContent)) return true
    return opening.attributes.slice(opening.attributes.indexOf(spread)).some((a) => a.type === "JSXAttribute" && a.name.name === name)
  }
  function destructured(declarator, name) {
    const out = []
    for (let n = declarator; n; n = n.parent) {
      for (const b of n.bindings?.values() ?? []) {
        if (b.node !== declarator) continue
        if (b.path?.prop === name) out.push(...(references.get(b) ?? []))
        else if (b.path?.rest && !b.path.rest.includes(name)) {
          for (const r of references.get(b) ?? []) if (r.parent.type === "JSXSpreadAttribute" && !overridden(r.parent, name)) out.push(r.parent)
        }
      }
    }
    return out
  }
  const isDrawn = (binding, name) => !!slotsOf(binding, name)?.some((s) => !s.unsure)

  // --- remembering answers -------------------------------------------------------
  // Two wrappers that each render the last one twice would double the work at
  // every level. An answer that ran into a circle depends on where it was asked
  // from, so only the others are kept.
  let circles = 0
  const answers = new Map()
  function remember(owner, key, work) {
    if (!answers.has(owner)) answers.set(owner, new Map())
    const known = answers.get(owner)
    if (known.has(key)) return known.get(key)
    const before = circles
    const answer = work()
    if (circles === before) known.set(key, answer)
    return answer
  }

  // --- upward: is this inside one of `wanted`? -----------------------------------
  /**
   * @param from   the node to start above
   * @param wanted component names
   * @param seen   bindings already being followed
   * @param stop   look no further than this function (used inside a wrapper)
   * @param prop   the prop a spread is carrying, when `from` is a spread
   */
  function climb(from, wanted, seen = new Set(), stop = null, prop = "children") {
    let slot = from.type === "JSXSpreadAttribute" ? prop : "children"
    let doubt = null
    const give = (r) => (r.ok === false && doubt ? unsure(doubt, r.via) : r)
    let child = from
    for (let n = from.parent; n; child = n, n = n.parent) {
      if (n.type === "JSXAttribute") {
        slot = n.name.name
        if (/^on[A-Z]/.test(slot)) return unsure("it's rendered from an event handler")
        continue
      }
      if (n.type === "JSXElement") {
        const tag = resolveTag(n.openingElement.name)
        if (tag.kind === "mvds" && slot === "children" && wanted.includes(tag.name)) return OK
        if (tag.kind === "opaque") doubt ??= `can't see what <${tag.name}> renders`
        if (tag.kind === "local") {
          const slots = slotsOf(tag.binding, slot)
          if (!slots) doubt ??= `can't see where <${tag.binding.name}> renders its ${slot}`
          else if (seen.has(tag.binding)) circles++
          else {
            const inside = new Set(seen).add(tag.binding)
            const fn = functionOf(tag.binding)
            const r = remember(tag.binding, `slot\0${wanted}\0${slot}`, () =>
              every(slots.map((s) => (s.unsure ? unsure(s.unsure) : climb(s, wanted, inside, fn, slot))))
            )
            if (r.ok === true && !r.cycle) return OK
            if (r.ok === null) doubt ??= r.why
          }
        }
        slot = "children"
        continue
      }
      if (n === stop) return give(miss())
      if (n.type === "AssignmentExpression" && n.right === child) {
        let root = unwrap(n.left)
        while (isMember(root)) root = unwrap(root.object)
        const r = root.type === "Identifier" ? resolveName(root, root.name) : null
        if (r?.kind !== "local") return unsure("it's assigned to something that can't be followed")
        if (r.binding.kind === "function" || r.binding.kind === "class") return unsure(`it's attached to ${r.binding.name}`)
        return give(follow(r.binding, wanted, seen, stop))
      }
      if ((isCall(n) || n.type === "NewExpression") && n.callee !== child) {
        const name = calleeName(n)
        const object = unwrap(n.callee.object)
        if (isCall(n) && MUTATORS.has(name) && object?.type === "Identifier") {
          const r = resolveName(object, object.name)
          return r.kind === "local" ? give(follow(r.binding, wanted, seen, stop)) : unsure(`it's added to ${object.name}`)
        }
        const passes = isFunction(child) ? RUNS_CALLBACK.has(name) || namesComponent(n, child) : PASSES_VALUE.has(name) || isObjectAssign(n)
        if (!passes) return unsure(`it's handed to ${name ?? "a function"}() at ${where(n)}`)
      }
      if (/^Class(Private)?(Method|Property)$/.test(n.type) && keyName(n) !== "render") {
        return unsure("it comes from a method of a class")
      }
      if (n.type === "ObjectMethod" || (isFunction(n) && n.parent.type === "ObjectProperty")) {
        const stories = storiesRendering(n)
        if (stories.length) return give(every(stories.map(atStoryTop)))
      }
      if (n.type === "ObjectProperty" || n.type === "ObjectMethod") {
        const path = storyPath(n)
        if (path) return give(insideStoryArgs(path, wanted))
        if (!insideJsx(n)) return give(unsure(`it's stored in an object at ${where(n)}`))
      }
      const owner = ownerOf(n)
      if (owner?.opaque) return unsure(owner.opaque)
      if (owner) return give(follow(owner, wanted, seen, stop))
    }
    return give(miss())
  }
  /** `const Row = observer(() => …)`: whatever the call is, its result is named as a component. */
  function namesComponent(call, child) {
    if (call.arguments[0] !== child) return false
    let n = call
    while (n.parent && (unwrap(n.parent) !== n.parent || isCall(n.parent))) n = n.parent
    return n.parent.type === "ExportDefaultDeclaration" || (n.parent.type === "VariableDeclarator" && /^[A-Z]/.test(n.parent.id.name ?? ""))
  }
  /** An object literal written straight into JSX, such as a render-prop map. */
  function insideJsx(node) {
    for (let n = node.parent; n && !isFunction(n); n = n.parent) {
      if (n.type === "JSXExpressionContainer") return true
      if (n.type === "VariableDeclarator") return false
    }
    return false
  }

  function follow(binding, wanted, seen, stop) {
    if (seen.has(binding)) {
      circles++
      return CYCLE
    }
    return remember(binding, `in\0${wanted}\0${stop ? where(stop) + stop.start : ""}`, () => {
      const next = new Set(seen).add(binding)
      const sites = sitesOf(binding)
      if (!sites.length) return noSites(binding)
      const r = every(
        sites.map((s) => {
          if (s.story) return atStoryTop(s.story)
          if (s.unsure) return unsure(s.unsure, at(s.node))
          const up = climb(s.node, wanted, next, stop)
          return up.ok === true || up.via ? up : { ...up, via: s.element ? at(s.node) : undefined }
        })
      )
      return r.cycle ? miss() : r
    })
  }

  // --- downward: does this contain `part`? ---------------------------------------
  // `seen` holds two kinds of thing: function nodes whose body is being read from
  // one place they're used, and bindings whose callers are being asked.
  function contains(node, part, seen) {
    let doubt = null
    let circular = false
    let missing = null // a caller that hands in something else
    const take = (r) => {
      if (r.cycle) circular = true
      else if (r.ok === true) return true
      else if (r.ok === null) doubt ??= r.why
      else missing ??= r
      return false
    }
    const visit = (n) => {
      n = unwrap(n)
      if (!n) return false
      if (isFunction(n) || n.type === "ClassMethod") return returnsOf(n).some(visit)
      if (isCall(n)) {
        if (visit(n.callee) || n.arguments.some(visit)) return true
        const name = calleeName(n)
        const local = n.callee.type === "Identifier" && lookup(n, n.callee.name)
        const known = isMember(n.callee) ? KEEPS.has(name) : local && resolveBinding(local).kind === "local"
        if (!known && !PASSES_VALUE.has(name) && !RUNS_CALLBACK.has(name)) doubt ??= `can't see what ${text(n)} gives`
        return false
      }
      switch (n.type) {
        case "JSXElement":
          return visitElement(n)
        case "Identifier":
          return isReference(n) && visitName(n)
        case "ConditionalExpression":
          return visit(n.consequent) || visit(n.alternate)
        case "LogicalExpression":
          return (n.operator !== "&&" && visit(n.left)) || visit(n.right)
        case "UnaryExpression":
        case "BinaryExpression":
        case "TemplateLiteral":
          return false
        case "MemberExpression":
        case "OptionalMemberExpression":
          return n.object.type === "ThisExpression" ? visitThis(n) : visit(n.object)
        case "ThisExpression":
          doubt ??= "it comes from a class"
          return false
      }
      for (const c of childNodes(n)) if (visit(c)) return true
      return false
    }
    function visitElement(n) {
      const tag = resolveTag(n.openingElement.name)
      if (tag.kind === "mvds" && tag.name === part) return true
      if (tag.kind === "unresolved") doubt ??= tag.why
      if (tag.kind === "opaque") doubt ??= `can't see what <${tag.name}> renders`
      const written = n.children.some(hasContent)
      if (tag.kind === "local") {
        const { binding } = tag
        const fn = functionOf(binding)
        if (!seen.has(fn ?? binding.node)) {
          seen.add(fn ?? binding.node)
          const render = fn ?? (binding.kind === "class" ? binding.node.body.body.find((m) => keyName(m) === "render") : null)
          // Its own {children} are looked at below, where they're written.
          if (!render) doubt ??= `can't see what <${binding.name}> renders`
          else if (take(contains(render, part, seen))) return true
        }
        if (written && !isDrawn(binding, "children") && n.children.some(visit)) {
          doubt ??= `can't see where <${binding.name}> renders its children`
          return false
        }
      }
      if (n.children.some(visit)) return true
      for (const a of n.openingElement.attributes) {
        if (a.type === "JSXSpreadAttribute") {
          if (written) continue
          for (const v of spreadValues(a.argument, "children", new Set())) {
            if (v.param && !seen.has(v.param.node) && take(handedIn(v.param, a, part, seen, "children"))) return true
            if (v.expr && visit(v.expr)) return true
          }
          continue
        }
        // JSX in another prop counts if it's drawn: not in a handler, and not in a
        // local wrapper that ignores the prop.
        const name = a.name.name
        const drawn = tag.kind !== "local" || isDrawn(tag.binding, name)
        if (/^on[A-Z]/.test(name) || !drawn) continue
        const before = [doubt, missing]
        if (visit(a.value)) return true
        // `className={cn(…)}` not being readable says nothing about what's drawn.
        if (name !== "children" && (tag.kind !== "local" || PLAIN_PROPS.has(name))) [doubt, missing] = before
      }
      return false
    }
    function visitName(n) {
      const r = resolveName(n, n.name)
      if (r.kind !== "local" || seen.has(r.binding)) return false
      const b = r.binding
      if (b.kind === "param") {
        // Reading a wrapper from one use of it: what that use passes is looked at
        // there, and what other uses pass says nothing about this one.
        return seen.has(b.node) ? false : take(handedIn(b, n, part, seen))
      }
      const from = destructuredParam(b)
      if (from) return seen.has(from.param.node) ? false : take(handedIn(from.param, n, part, seen, from.prop, b.path.fallback))
      seen.add(b)
      if (b.kind === "variable") {
        const loop = b.node.parent.parent
        if (!b.node.init && /^For(Of|In)Statement$/.test(loop.type)) doubt ??= `can't see what ${b.name} holds`
        if (visit(b.node.init)) return true
      } else {
        const fn = functionOf(b)
        if (fn && visit(fn)) return true
      }
      return writesTo(b).some((w) => w.values.some(visit))
    }
    function visitThis(n) {
      let c = n
      while (c && !/^Class(Body)$/.test(c.type)) c = c.parent
      const member = c?.body.find((m) => keyName(m) === n.property.name)
      if (!member || seen.has(member)) {
        if (!member) doubt ??= `can't see what ${text(n)} holds`
        return false
      }
      seen.add(member)
      return visit(member.type === "ClassMethod" ? member : member.value)
    }
    if (visit(node)) return OK
    return doubt ? unsure(doubt) : (missing ?? (circular ? CYCLE : miss()))
  }
  /** What a function can return, leaving out functions inside it. */
  function returnsOf(fn) {
    if (fn.body.type !== "BlockStatement") return [fn.body]
    const out = []
    const walk = (n) => {
      if (n.type === "ReturnStatement" && n.argument) out.push(n.argument)
      else if (!isFunction(n) && !n.type.startsWith("Class") && !n.type.startsWith("JSX")) for (const c of childNodes(n)) walk(c)
    }
    walk(fn.body)
    return out
  }
  /** `const { children } = props` further down a component. */
  function destructuredParam(b) {
    if (b.kind !== "variable" || !b.path.prop || !b.constant) return null
    const init = unwrap(b.node.init)
    const r = init?.type === "Identifier" ? resolveName(init, init.name) : null
    return r?.kind === "local" && r.binding.kind === "param" && r.binding.path.whole && !isWritten(r.binding, b.path.prop)
      ? { param: r.binding, prop: b.path.prop }
      : null
  }

  /** Who gives the component that owns `param` its props. Null if that can't be seen. */
  function callersOf(param) {
    if (param.index !== 0) return null
    const fn = param.node
    if (fn.type === "ObjectMethod" || fn.parent.type === "ObjectProperty") {
      const stories = storiesRendering(fn)
      return stories.length ? { owner: fn, name: "this story", sites: stories.map((story) => ({ story })) } : null
    }
    const owner = componentOwning(fn)
    return owner && { owner, name: owner.name, sites: sitesOf(owner) }
  }

  /** A prop rendered by the component that owns `param`: every caller must pass `part` in it. */
  function handedIn(param, ref, part, seen, prop = param.path.prop ?? memberName(ref), fallback = param.path.fallback) {
    const callers = prop ? callersOf(param) : null
    if (!callers) return unsure(`can't see what ${text(ref)} holds`)
    const { owner, name, sites } = callers
    if (seen.has(owner)) {
      circles++
      return CYCLE
    }
    if (!sites.length) return unsure(`${name} takes its ${prop} from outside, and nothing uses it in the files checked`)
    return remember(owner, `holds\0${part}\0${prop}`, () => {
      // Callers are somewhere else, so what's been read on the way here doesn't
      // count against them. Only who is already being asked does.
      asked.add(owner)
      const next = new Set([...seen].filter((x) => asked.has(x))).add(owner)
      return every(
        sites.map((s) => {
          if (!s.element && !s.story) return unsure(s.unsure ?? `${name} is called directly at ${where(s.node)}`)
          const r = holds(s, part, new Set(next), prop, fallback)
          return s.element && r.ok === false && !r.via ? miss(at(s.element)) : r
        })
      )
    })
  }
  const asked = new WeakSet()
  const memberName = (ref) => (isMember(ref.parent) && !ref.parent.computed ? ref.parent.property.name : null)
  /** The binding of the component a function implements. */
  function componentOwning(fn) {
    for (let n = fn; n; n = n.parent) {
      const owner = ownerOf(n)
      if (owner) return owner.opaque || functionOf(owner) !== fn ? null : owner
      if (n !== fn && isFunction(n)) return null
    }
    return null
  }

  /** Does a use contain `part`, in its children or in another prop? */
  function holds(use, part, seen = new Set(), prop = "children", fallback = null) {
    const pending = [] // from spreads that may or may not carry the prop
    const settle = (values, ref) => {
      for (const v of values) {
        if (v.absent) continue
        const node = v.expr ?? v.node
        pending.push(v.param ? handedIn(v.param, ref, part, new Set(seen), prop) : node ? contains(node, part, new Set(seen)) : unsure(v.why))
      }
      return !values.some((v) => v.absent)
    }
    if (use.story) {
      if (settle(storyArg(use.story, prop), null)) return every(pending)
    } else {
      const { children, openingElement } = use.element
      if (prop === "children" && children.some(hasContent)) {
        const results = children.map((n) => contains(n, part, seen))
        return (
          results.find((r) => r.ok === true && !r.cycle) ??
          results.find((r) => r.ok === null) ??
          results.find((r) => r.via) ??
          results.find((r) => r.cycle) ??
          miss()
        )
      }
      for (const a of openingElement.attributes.toReversed()) {
        if (a.type === "JSXAttribute") {
          if (a.name.name !== prop) continue
          pending.push(a.value ? contains(a.value, part, seen) : miss())
          return every(pending)
        }
        if (settle(spreadValues(a.argument, prop, new Set()), a)) return every(pending)
      }
    }
    pending.push(fallback ? contains(fallback, part, seen) : miss())
    return every(pending)
  }

  // --- props -------------------------------------------------------------------
  // A prop's possible values. Each is one of:
  //   { absent }  { value, node }  { object: values }  { runtime, node }  { why }
  // and, before it's been read, { expr } or { param } (whatever the callers give).
  const text = (n) => project.load(n.file).text.slice(n.start, n.end).replace(/\s+/g, " ").slice(0, 60)
  const read = (values, name, seen) =>
    values.flatMap((v) => (v.param ? fromCallers(v.param, name, seen) : v.expr ? valuesOf(v.expr, seen) : [v]))

  function propValues(use, name, seen = new Set()) {
    if (use.story) return read(storyArg(use.story, name), name, seen)
    const out = []
    /** Adds values, and says whether an earlier source could still show through. */
    const settled = (values) => {
      out.push(...values.filter((v) => !v.absent))
      return !values.some((v) => v.absent)
    }
    // `cloneElement(<Card />, { onClick })` has the last word.
    let outer = use.element
    while (unwrap(outer.parent) !== outer.parent) outer = outer.parent
    const clone = outer.parent
    if (isCall(clone) && calleeName(clone) === "cloneElement" && clone.arguments[0] === outer && clone.arguments[1]) {
      if (settled(read(spreadValues(clone.arguments[1], name, seen), name, seen))) return out
    }
    for (const given of clonedOnto(use.element)) {
      settled(read(spreadValues(given, name, seen), name, seen).map((v) => ({ ...v, via: v.via ?? at(given) })))
    }
    for (const a of use.element.openingElement.attributes.toReversed()) {
      if (a.type === "JSXAttribute") {
        if (a.name.name !== name) continue
        if (!a.value) return [...out, { value: true, node: a }]
        return [...out, ...valuesOf(a.value.type === "JSXExpressionContainer" ? a.value.expression : a.value, seen)]
      }
      if (settled(read(spreadValues(a.argument, name, seen), name, seen))) return out
    }
    return [...out, { absent: true }]
  }

  /** Props a local wrapper adds to its children with cloneElement. */
  function clonedOnto(element) {
    let n = element.parent
    while (n && !isFunction(n) && n.type !== "JSXElement" && n.type !== "JSXAttribute") n = n.parent
    if (n?.type !== "JSXElement") return []
    const tag = resolveTag(n.openingElement.name)
    if (tag.kind !== "local") return []
    const out = []
    const look = (ref) => {
      const call = ref.parent
      if (!isCall(call)) return
      if (calleeName(call) === "cloneElement" && call.arguments[0] === ref && call.arguments[1]) out.push(call.arguments[1])
      // `Children.map(children, (child) => cloneElement(child, …))`
      const each = calleeName(call) === "map" ? unwrap(call.arguments[1]) : null
      for (const b of each?.bindings?.values() ?? []) if (b.kind === "param" && b.index === 0) (references.get(b) ?? []).forEach(look)
    }
    for (const s of slotsOf(tag.binding, "children") ?? []) if (!s.unsure) look(s)
    return out
  }

  /** What `{...expr}` gives for one prop: absent, an expression, a param to trace, or unknown. */
  function spreadValues(expr, name, seen) {
    expr = unwrap(expr)
    const unknown = [{ why: `can't see what {...${text(expr)}} passes` }]
    switch (expr.type) {
      case "NullLiteral":
      case "BooleanLiteral":
        return [{ absent: true }]
      case "ConditionalExpression":
        return [...spreadValues(expr.consequent, name, seen), ...spreadValues(expr.alternate, name, seen)]
      case "LogicalExpression":
        return expr.operator === "&&"
          ? [{ absent: true }, ...spreadValues(expr.right, name, seen)]
          : [...spreadValues(expr.left, name, seen), ...spreadValues(expr.right, name, seen)]
      case "ObjectExpression": {
        const out = []
        for (const p of expr.properties.toReversed()) {
          if (p.type === "SpreadElement") {
            // Callers are asked now, because if none gives it an earlier key counts.
            const values = spreadValues(p.argument, name, seen).flatMap((v) => (v.param ? fromCallers(v.param, name, seen) : [v]))
            out.push(...values.filter((v) => !v.absent))
            if (!values.some((v) => v.absent)) return out
            continue
          }
          if (p.computed) return [...out, ...unknown]
          if (keyName(p) === name) return [...out, { expr: p.type === "ObjectMethod" ? p : p.value }]
        }
        return [...out, { absent: true }]
      }
      case "MemberExpression": {
        // `...Base.args`
        const inner = memberValues(expr, seen)
        return inner?.flatMap((v) => (v.expr ? spreadValues(v.expr, name, seen) : v.absent ? [v] : unknown)) ?? unknown
      }
      case "Identifier": {
        if (expr.name === "undefined") return [{ absent: true }]
        const r = resolveName(expr, expr.name)
        if (r.kind !== "local") return unknown
        const b = r.binding
        if (seen.has(b)) circles++
        if (seen.has(b) || isWritten(b, name)) return unknown
        if (b.path?.rest?.includes(name)) return [{ absent: true }]
        if (!b.path?.rest && !b.path?.whole) return unknown
        if (b.kind === "param") return [{ param: b }]
        if (b.kind !== "variable" || !b.node.init || !(b.constant || b.path.rest)) return unknown
        return spreadValues(b.node.init, name, new Set(seen).add(b))
      }
      default:
        return unknown
    }
  }
  /** `Base.args`, where Base is an object written out in the code. */
  function memberValues(expr, seen) {
    if (expr.object.type !== "Identifier" || expr.computed) return null
    const base = resolveName(expr, expr.object.name)
    if (base.kind !== "local" || base.binding.kind !== "variable" || !base.binding.constant) return null
    return spreadValues(expr.object, expr.property.name, seen)
  }

  /** The values every caller gives a prop of the component that owns `param`. */
  function fromCallers(param, name, seen) {
    const callers = callersOf(param)
    if (!callers) return [{ why: `can't see where ${name} comes from` }]
    const { owner, sites } = callers
    if (seen.has(owner)) {
      circles++
      return [{ absent: true }] // the other callers are being asked already
    }
    return remember(owner, `prop\0${name}`, () => {
      if (!sites.length) return [{ why: `${callers.name} passes ${name} on, and nothing uses it in the files checked` }]
      const next = new Set(seen).add(owner)
      const values = sites.flatMap((s) => {
        if (!s.element && !s.story) return [{ why: s.unsure ?? `${callers.name} is called directly at ${where(s.node)}` }]
        return propValues(s, name, next).map((v) => (s.element ? { ...v, via: v.via ?? at(s.element), site: v.site ?? s.element } : v))
      })
      const defaults = owner.kind && writesTo(owner).some((w) => w.keys.includes("defaultProps"))
      const unique = new Map()
      for (const v of values) {
        const shown = v.absent && defaults ? { ...v, absent: false, why: `${callers.name}.defaultProps may set ${name}` } : v
        unique.set([shown.absent, shown.why, JSON.stringify(shown.value), shown.node?.start, shown.node?.file, shown.site?.start, shown.site?.file].join("\0"), shown)
      }
      return [...unique.values()]
    })
  }

  function valuesOf(node, seen) {
    node = unwrap(node)
    const runtime = [{ runtime: true, node }]
    const withFallback = (values, fallback) => (fallback ? values.flatMap((v) => (v.absent ? valuesOf(fallback, seen) : [v])) : values)
    switch (node?.type) {
      case "StringLiteral":
      case "NumericLiteral":
      case "BooleanLiteral":
        return [{ value: node.value, node }]
      case "NullLiteral":
        return [{ absent: true }]
      case "TemplateLiteral":
        return node.expressions.length ? runtime : [{ value: node.quasis[0].value.cooked, node }]
      case "UnaryExpression":
        return node.operator === "-" && node.argument.type === "NumericLiteral" ? [{ value: -node.argument.value, node }] : runtime
      case "ConditionalExpression":
        return [...valuesOf(node.consequent, seen), ...valuesOf(node.alternate, seen)]
      case "LogicalExpression":
        return node.operator === "&&"
          ? [{ absent: true }, ...valuesOf(node.right, seen)]
          : [...valuesOf(node.left, seen), ...valuesOf(node.right, seen)]
      case "ObjectExpression": {
        const inner = node.properties.map((p) => (p.type === "ObjectProperty" ? valuesOf(p.value, seen) : [{ runtime: true, node: p }]))
        return [{ object: inner.flat(), node }]
      }
      case "MemberExpression": {
        // `props.type` inside a component.
        const r = node.object.type === "Identifier" && !node.computed ? resolveName(node, node.object.name) : null
        const b = r?.kind === "local" ? r.binding : null
        if (b?.kind !== "param" || !b.path.whole || isWritten(b, node.property.name) || !callersOf(b)) return runtime
        return fromCallers(b, node.property.name, seen)
      }
      case "Identifier": {
        if (node.name === "undefined") return [{ absent: true }]
        const r = resolveName(node, node.name)
        if (r.kind !== "local") return runtime
        const b = r.binding
        if (seen.has(b)) circles++
        if (seen.has(b) || isWritten(b)) return runtime
        if (b.kind === "variable" && b.constant && b.path.whole && b.node.init) return valuesOf(b.node.init, new Set(seen).add(b))
        const from = destructuredParam(b)
        if (from && callersOf(from.param)) return withFallback(fromCallers(from.param, from.prop, seen), b.path.fallback)
        if (b.kind !== "param") return runtime
        if (b.path.prop && callersOf(b)) return withFallback(fromCallers(b, b.path.prop, seen), b.path.fallback)
        return elementsOf(b, seen) ?? runtime
      }
      default:
        return runtime
    }
  }
  /** `[1, 2, 3].map((cols) => …)`: the parameter is one of the elements. */
  function elementsOf(param, seen) {
    const call = param.node.parent
    if (!param.path.whole || param.index !== 0 || !isCall(call) || calleeName(call) !== "map") return null
    let array = unwrap(call.callee.object)
    if (array?.type === "Identifier") {
      const r = resolveName(array, array.name)
      array = r.kind === "local" && r.binding.constant && r.binding.path.whole && !isWritten(r.binding) ? unwrap(r.binding.node.init) : null
    }
    if (array?.type !== "ArrayExpression") return null
    return array.elements.flatMap((e) => (e && e.type !== "SpreadElement" ? valuesOf(e, seen) : [{ runtime: true, node: param.node }]))
  }

  // --- applying the rules --------------------------------------------------------
  const describe = (v) => (v.node ? text(v.node) : "")
  /**
   * `when: { asChild: false }`: the rule holds unless the prop is given. Returns a
   * function from a failing value to "yes", "no" or a reason it can't be told,
   * because one caller's asChild says nothing about another caller's onClick.
   */
  const conditions = (when, use) => {
    const props = Object.entries(when ?? {}).map(([prop, wanted]) => ({
      prop,
      matches: propValues(use, prop).map((v) => ({ site: v.site, is: v.absent ? wanted === false : "value" in v ? v.value === wanted : null })),
    }))
    return (v) => {
      let doubt = null
      for (const { prop, matches } of props) {
        const same = v?.site ? matches.filter((m) => m.site === v.site) : []
        const relevant = same.length ? same : matches
        if (relevant.every((m) => m.is === false)) return { holds: false }
        if (!relevant.every((m) => m.is === true)) doubt ??= `can't tell what ${prop} is`
      }
      return { holds: true, doubt }
    }
  }

  function judge(use, rule) {
    const condition = conditions(rule.when, use)
    const out = []
    const add = (headline, r, value) => {
      if (r.ok === true && !r.cycle) return // a circle proves nothing
      const { holds: applies, doubt } = condition(value)
      if (!applies) return
      if (r.ok === null || doubt) out.push({ status: "unproven", headline, why: r.why ?? doubt, via: r.via })
      else out.push({ status: "violation", headline, via: r.via })
    }
    if (rule.inside) {
      add(`Needs a ${list(rule.inside)} around it.`, use.story ? atStoryTop(use.story) : climb(use.element, rule.inside))
    }
    for (const part of rule.parts ?? []) add(`Needs a ${part} inside it.`, holds(use, part))
    const excused = (v) => !condition(v).holds
    for (const prop of rule.props?.disallow ?? []) {
      for (const v of worst(propValues(use, prop), (x) => !x.absent && x.value !== false && !excused(x))) {
        add(`Can't take ${prop}.`, v.why ? unsure(v.why, v.via) : miss(v.via), v)
      }
    }
    for (const [prop, allowed] of Object.entries(rule.props?.allow ?? {})) {
      const flat = propValues(use, prop).flatMap((v) => (v.object ? v.object.map((o) => ({ ...o, via: v.via, site: v.site })) : [v]))
      for (const v of worst(flat, (x) => !x.absent && !("value" in x && allowed.includes(x.value)) && !excused(x))) {
        if (v.why) add(`Limits ${prop}.`, unsure(v.why, v.via), v)
        else if ("value" in v) add(`Can't take ${prop}=${JSON.stringify(v.value)}.`, miss(v.via), v)
        else add(`Limits ${prop}.`, unsure(`${prop} is only known at runtime: ${describe(v)}`, v.via), v)
      }
    }
    return out
  }
  /** The first value that fails, preferring one that is known to be wrong. */
  function worst(values, bad) {
    const failing = values.filter(bad)
    const known = failing.find((v) => !v.why && !v.runtime)
    return known ? [known] : failing.slice(0, 1)
  }

  const settle = "Write it so the answer is visible in the code, or add `mvds-allow component-usage — <reason>` to the line."
  const allowance = (file, n) => {
    const m = project.load(file).text.split("\n")[n - 1]?.match(/mvds-allow:?\s+[a-z0-9,\s-]*?component-usage\b(.*)$/i)
    if (!m) return null
    return /[\p{L}\p{N}]{2,}/u.test(m[1].replace(/\*\/.*$/, "").replace(/^\s*(—|–|-+|:)/, "")) ? "reason" : "bare"
  }
  function report(f) {
    const allowed = allowance(f.file, f.line)
    if (allowed === "reason") return
    if (allowed === "bare") f.detail = `${f.detail ?? ""} The mvds-allow on this line needs a reason: mvds-allow component-usage — <reason>.`.trim()
    findings.push(f)
  }

  /** `outside`: the use is in a wrapper that isn't being checked, so only a caller that is gets told. */
  function check(component, use, place, outside = false) {
    if (!outside) uses++
    for (const rule of usage[component].rules ?? []) {
      for (const { status, headline, why, via } of judge(use, rule)) {
        if (outside && !(via && scanned.has(via.file))) continue
        const elsewhere = via && (via.file !== place.file || via.line !== place.line) ? via : null
        report({
          status,
          ...(outside ? via : place),
          component,
          message: headline,
          detail: [
            why && `This can't be checked: ${why}.`,
            outside ? `It's rendered by ${place.file}:${place.line}, which this line uses.` : elsewhere && `The use to look at is ${elsewhere.file}:${elsewhere.line}.`,
          ]
            .filter(Boolean)
            .join(" "),
          reason: rule.reason,
          fix: status === "unproven" ? `${rule.fix} ${settle}` : rule.fix,
          ...(elsewhere && !outside && { related: elsewhere }),
        })
      }
    }
  }

  const storyComponents = [] // `component:` values the story check has covered
  for (const m of mods) {
    // An import that leads nowhere hides whatever it was meant to bring in.
    for (const n of m.program.body) {
      if (!n.source || n.importKind === "type" || n.exportKind === "type") continue
      if (project.resolveImport(m.file, n.source.value).kind === "missing" && !/\.(css|scss|svg|png|jpe?g|gif|webp|json|mdx?)(\?.*)?$/.test(n.source.value)) {
        report({
          status: "unresolved", ...at(n), component: n.source.value,
          message: `This path doesn't lead to a file, so any MVDS component it brings in can't be checked.`,
          fix: "Fix the path, or add its alias to tsconfig.json.",
        })
      }
    }
    for (const el of m.elements) {
      const tag = resolveTag(el.openingElement.name)
      const name = text(el.openingElement.name)
      if (tag.kind === "mvds") check(tag.name, { element: el }, at(el))
      if (tag.kind === "unresolved") {
        // The import itself is already reported above.
        const b = lookup(el, name.split(".")[0])
        if (b?.kind === "import" && project.resolveImport(m.file, b.source).kind === "missing") continue
        report({
          status: "unresolved", ...at(el), component: name,
          message: `Can't tell what this is: ${tag.why}.`,
          fix: `Import it from ${PACKAGE} or from a path the project's tsconfig.json knows.`,
        })
      }
    }
    for (const { node, source } of m.dynamicImports) {
      if (project.isFollowed(m, node) || node.isTypeOnly) continue
      const { kind, file } = project.resolveImport(m.file, source)
      if (kind !== "mvds" && kind !== "uses-mvds" && !(kind === "file" && exportsMvds(file))) continue
      report({
        status: "unresolved", ...at(node), component: source,
        message: "It's loaded in a way that can't be followed, so the MVDS components it brings in can't be checked.",
        fix: `Use a normal import, or lazy(() => import("…").then((m) => ({ default: m.Name }))).`,
      })
    }
    // Stories that give `component` and `args` but no `render` still render it.
    const s = storiesOf(m.file)
    for (const story of s?.stories ?? []) {
      const ctx = { ...s, story }
      const c = storyComponent(ctx)
      if (c?.kind !== "mvds") continue
      storyComponents.push(c.expr)
      if (rendersItself(ctx)) check(c.name, { story: ctx }, at(story.object))
    }
  }
  for (const m of project.modules.values()) {
    if (!m || scanned.has(m.file)) continue
    for (const el of m.elements) {
      const tag = resolveTag(el.openingElement.name)
      if (tag.kind === "mvds") check(tag.name, { element: el }, at(el), true)
    }
  }

  for (const { node, name } of passedAsValue) {
    const p = node.parent
    if (usage[name] && !usage[name].rules) continue
if (usage[name] && isMember(p) && p.object === node) continue // `Card.displayName`
    if (p.type === "ExportDefaultDeclaration") continue // followed wherever it's imported
    if (storyComponents.some((e) => within(node, e)) || storyPath(node)?.keys[0] === "subcomponents") continue
    report({
      status: "unproven", ...at(node), component: name,
      message: "It's passed as a value, so where it ends up can't be checked.",
      fix: `Write it as a tag, <${name}>, where it's rendered. ${settle}`,
    })
  }
  function within(node, ancestor) {
    for (let n = node; n; n = n.parent) if (n === ancestor) return true
    return false
  }

  for (const f of project.failures) {
    if (!scanned.has(f.file)) continue
    findings.push({
      status: "unresolved", file: f.file, line: f.line, component: "(file)",
      message: `This file can't be read as JavaScript: ${f.message}.`, fix: "Fix the syntax error.",
    })
  }

  for (const f of files) {
    if (isCodeFile(f)) continue
    const source = host.read(f) ?? ""
    if (!source.includes(PACKAGE) || /mvds-allow component-usage\s*(—|–|-+|:)\s*\w{2}/.test(source)) continue
    findings.push({
      status: "unresolved", file: f, line: 1, component: "(file)",
      message: "This kind of file can't be checked, and it uses MVDS.",
      fix: "Move the components into a .tsx file, or add `mvds-allow component-usage — <reason>` anywhere in this one.",
    })
  }

  // The resolver can break too. A plain text search is the second opinion: if
  // files import a component by name and use it as a tag, some must be found.
  if (!uses) {
    const seen = mods.filter((m) => mentions(m.text, usage, library))
    if (seen.length) {
      findings.push({
        status: "unresolved", file: seen[0].file, line: 1, component: "(check)",
        message: `${seen.length} file(s) appear to use MVDS components, but none were found. The check itself is broken.`,
        fix: "Report this at https://github.com/beckharrisdesign/mvds/issues.",
      })
    }
  }

  findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
  return { uses, findings }
}

function mentions(source, usage, library) {
  const anywhere = Object.keys(library).length > 0
  for (const [, names, spec] of source.matchAll(/^\s*import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/gm)) {
    if (!anywhere && spec !== PACKAGE) continue
    for (const n of names.split(",")) {
      const [imported, local = imported] = n.trim().split(/\s+as\s+/)
      if (usage[imported] && source.includes(`<${local}`)) return true
    }
  }
  return false
}

/** One finding, as the lines both commands print. */
export function formatFinding(f) {
  return [
    `${f.file}:${f.line}  ${f.component}  ${f.status}`,
    `  ${f.message}${f.reason ? ` ${f.reason}` : ""}`,
    f.detail && `  ${f.detail}`,
    `  → ${f.fix}`,
  ]
    .filter(Boolean)
    .join("\n")
}
