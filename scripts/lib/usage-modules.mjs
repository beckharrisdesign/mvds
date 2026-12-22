// Reading a project well enough to know which component a JSX tag is: parse
// every file, bind every name to its scope, and follow imports to where a name
// is really defined.
//
// No filesystem access of its own. The caller passes a host ({ read, isFile }),
// so a whole project can be a Map in a test. (openspec: add-component-manifests,
// design D5–D6)
import { parse, parseExpression } from "@babel/parser"

export const PACKAGE = "@beckharrisdesign/mvds"

const CODE = /\.(tsx|ts|jsx|js|mts|mjs|cjs)$/
export const isCodeFile = (f) => CODE.test(f) && !/\.d\.[mc]?ts$|\.min\.js$/.test(f)

// --- paths (POSIX only, so nothing depends on the host OS) ---------------------
export function normalize(path) {
  const out = []
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue
    if (part === ".." && out.length && out.at(-1) !== "..") out.pop()
    else out.push(part)
  }
  return (path.startsWith("/") ? "/" : "") + out.join("/")
}
const dirname = (p) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) || "/" : "")
const join = (...parts) => normalize(parts.filter(Boolean).join("/"))
function* upwards(file) {
  let dir = dirname(file)
  for (;;) {
    yield dir
    if (dir === "" || dir === "/") return
    dir = dirname(dir)
  }
}

// --- the syntax tree -----------------------------------------------------------
const SKIP = new Set([
  "loc", "start", "end", "range", "extra", "type", "parent", "file", "bindings",
  "leadingComments", "trailingComments", "innerComments", "errors", "comments", "tokens",
])
const TYPE_KEYS = new Set([
  "typeAnnotation", "typeParameters", "typeArguments", "returnType", "superTypeParameters", "implements",
])
const TS_WRAPPERS = new Set([
  "TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSInstantiationExpression", "TSTypeAssertion",
  "TSExportAssignment",
])

export function* childNodes(node) {
  for (const key in node) {
    if (SKIP.has(key) || TYPE_KEYS.has(key)) continue
    const value = node[key]
    if (!value || typeof value !== "object") continue
    for (const child of Array.isArray(value) ? value : [value]) {
      if (!child || typeof child.type !== "string") continue
      if (child.type.startsWith("TS") && !TS_WRAPPERS.has(child.type) && child.type !== "TSImportEqualsDeclaration") continue
      yield child
    }
  }
}

/** Strip `as`, `satisfies`, `!` and the like. */
export function unwrap(node) {
  while (node && (TS_WRAPPERS.has(node.type) || node.type === "ParenthesizedExpression")) node = node.expression
  return node
}

export const isFunction = (n) =>
  !!n && /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|ObjectMethod)$/.test(n.type)

export const keyName = (prop) =>
  prop.computed ? null : (prop.key?.name ?? (prop.key?.value !== undefined ? String(prop.key.value) : null))

/** `const Tile = Card`: another name for the same value. */
export const isAlias = (declarator) =>
  declarator.id.type === "Identifier" && declarator.parent.kind === "const" && unwrap(declarator.init)?.type === "Identifier"

/** `const { Card, Badge: B } = UI`, with every name written out. */
export const takenApart = (node) =>
  node.parent.type === "VariableDeclarator" &&
  node.parent.init === node &&
  node.parent.id.type === "ObjectPattern" &&
  node.parent.id.properties.every((p) => p.type !== "RestElement" && keyName(p))

const isScope = (n) =>
  isFunction(n) || /^(Program|BlockStatement|ForStatement|ForOfStatement|ForInStatement|CatchClause|ClassMethod|SwitchStatement|StaticBlock)$/.test(n.type)

/** Every name a pattern binds, with how it is reached from the whole value. */
function patternNames(pattern, path, out) {
  if (!pattern) return
  switch (pattern.type) {
    case "Identifier":
      out.push({ id: pattern, path })
      break
    case "AssignmentPattern":
      patternNames(pattern.left, path && { ...path, fallback: pattern.right }, out)
      break
    case "ObjectPattern": {
      const taken = []
      for (const p of pattern.properties) {
        if (p.type === "RestElement") {
          patternNames(p.argument, path.whole ? { rest: taken } : { deep: true }, out)
        } else {
          const key = keyName(p)
          taken.push(key)
          patternNames(p.value, path.whole && key ? { prop: key } : { deep: true }, out)
        }
      }
      break
    }
    case "ArrayPattern":
      for (const e of pattern.elements) patternNames(e, { deep: true }, out)
      break
    case "RestElement":
      patternNames(pattern.argument, { deep: true }, out)
      break
    case "TSParameterProperty":
      patternNames(pattern.parameter, path, out)
  }
}

function buildTree(file, ast) {
  const identifiers = []
  const elements = []
  const dynamicImports = []
  const reassigned = [] // names set by `[a] = …` or `for (a of …)`
  const declare = (scope, name, binding) => {
    scope.bindings ??= new Map()
    if (!scope.bindings.has(name)) scope.bindings.set(name, { name, file, ...binding })
  }
  const visit = (node, parent, scope) => {
    node.parent = parent
    node.file = file
    if (node.type === "FunctionDeclaration" && node.id) declare(scope, node.id.name, { kind: "function", node })
    if (node.type === "ClassDeclaration" && node.id) declare(scope, node.id.name, { kind: "class", node })
    if (node.type === "VariableDeclarator") {
      const names = []
      patternNames(node.id, { whole: true }, names)
      for (const { id, path } of names) {
        declare(scope, id.name, { kind: "variable", node, path, constant: parent.kind === "const" })
      }
    }
    if (node.type === "TSImportEqualsDeclaration") {
      // `import UI = require("…")`
      const source = node.moduleReference.expression?.value
      if (source) declare(scope, node.id.name, { kind: "import", node, source, imported: "*", typeOnly: node.importKind === "type" })
      return
    }
    const target = node.type === "AssignmentExpression" || /^For(Of|In)Statement$/.test(node.type) ? node.left : null
    if (target && (target.type.endsWith("Pattern") || (target.type === "Identifier" && node.type !== "AssignmentExpression"))) {
      const names = []
      patternNames(target, { whole: true }, names)
      reassigned.push(...names.map((n) => n.id))
    }
    const loaded = importedSource(node)
    if (loaded) dynamicImports.push({ node, source: loaded })
    if (node.type === "ImportDeclaration") {
      for (const s of node.specifiers) {
        declare(scope, s.local.name, {
          kind: "import",
          node: s,
          source: node.source.value,
          typeOnly: node.importKind === "type" || s.importKind === "type",
          imported:
            s.type === "ImportNamespaceSpecifier" ? "*" : s.type === "ImportDefaultSpecifier" ? "default" : (s.imported.name ?? s.imported.value),
        })
      }
    }
    const inner = isScope(node) ? node : scope
    if (isFunction(node) || node.type === "ClassMethod") {
      node.params.forEach((param, index) => {
        const names = []
        patternNames(param, { whole: true }, names)
        for (const { id, path } of names) declare(node, id.name, { kind: "param", node, path, index })
      })
      if (node.type === "FunctionExpression" && node.id) declare(node, node.id.name, { kind: "self", node })
    }
    if (node.type === "Identifier" || node.type === "JSXIdentifier") identifiers.push(node)
    if (node.type === "JSXElement") elements.push(node)
    for (const child of childNodes(node)) visit(child, node, inner)
  }
  visit(ast.program, null, ast.program)
  return { identifiers, elements, dynamicImports, reassigned }
}

/** The binding a name refers to at `node`, or null for a global. */
export function lookup(node, name) {
  for (let n = node; n; n = n.parent) {
    const b = n.bindings?.get(name)
    if (b) return b
  }
  return null
}

/** Is this identifier a use of a value, rather than a declaration, key or label? */
export function isReference(id) {
  const p = id.parent
  if (!p) return false
  switch (p.type) {
    case "MemberExpression":
    case "OptionalMemberExpression":
      return p.object === id || p.computed
    case "JSXMemberExpression":
      return p.object === id
    case "JSXAttribute":
    case "JSXClosingElement":
    case "JSXNamespacedName":
    case "ImportSpecifier":
    case "ImportDefaultSpecifier":
    case "ImportNamespaceSpecifier":
    case "ExportSpecifier":
    case "ExportNamespaceSpecifier":
    case "LabeledStatement":
    case "BreakStatement":
    case "ContinueStatement":
    case "MetaProperty":
    case "RestElement":
    case "ObjectPattern":
    case "ArrayPattern":
    case "CatchClause":
      return false
    case "ObjectProperty":
      // `{ children }` is a use of `children`; in a pattern it's a declaration.
      if (p.parent.type === "ObjectPattern") return false
      return p.value === id || p.computed
    case "ObjectMethod":
    case "ClassMethod":
    case "ClassProperty":
      return p.value === id
    case "AssignmentPattern":
      return p.right === id
    case "VariableDeclarator":
      return p.init === id
    case "FunctionDeclaration":
    case "FunctionExpression":
    case "ArrowFunctionExpression":
      return p.body === id
    case "ClassDeclaration":
    case "ClassExpression":
      return p.superClass === id
    case "UnaryExpression":
      return p.operator !== "typeof"
    default:
      return true
  }
}

function moduleExports(program) {
  const named = new Map() // exported name → { local } | { source, name } | { node }
  const stars = []
  const types = new Set()
  for (const n of program.body) {
    if (n.type === "ExportAllDeclaration") {
      if (n.exportKind !== "type") stars.push(n.source.value)
    } else if (n.type === "ExportNamedDeclaration") {
      for (const s of n.specifiers) {
        const as = s.exported.name ?? s.exported.value
        if (n.exportKind === "type" || s.exportKind === "type") {
          types.add(as)
          continue
        }
        if (s.type === "ExportNamespaceSpecifier") named.set(as, { source: n.source.value, name: "*" })
        else if (n.source) named.set(as, { source: n.source.value, name: s.local.name ?? s.local.value })
        else named.set(as, { local: s.local.name })
      }
      const d = n.declaration
      if (d?.type.startsWith("TS")) types.add(d.id?.name)
      else if (d?.type === "VariableDeclaration") {
        for (const v of d.declarations) {
          const names = []
          patternNames(v.id, { whole: true }, names)
          for (const { id } of names) named.set(id.name, { local: id.name })
        }
      } else if (d?.id) named.set(d.id.name, { local: d.id.name })
    } else if (n.type === "ExportDefaultDeclaration") {
      const d = unwrap(n.declaration)
      if (d.type === "Identifier") named.set("default", { local: d.name })
      else if (d.id && d.type.endsWith("Declaration")) named.set("default", { local: d.id.name })
      else named.set("default", { node: n })
    }
  }
  return { named, stars, types }
}

const EXTENSIONS = ["", ".tsx", ".ts", ".jsx", ".js", ".mts", ".mjs", ".cjs", ".d.ts"]
const INDEXES = ["/index.tsx", "/index.ts", "/index.jsx", "/index.js", "/index.mjs", "/index.d.ts"]

/**
 * @param {{
 *   host: { read: (path: string) => string | null, isFile: (path: string) => boolean },
 *   files: string[],                          files whose uses are checked
 *   names: Set<string>,                       every component MVDS exports
 *   library?: Record<string, unknown>,        inside MVDS: component file → anything
 * }} input
 */
export function createProject({ host, files, names, library = {} }) {
  const modules = new Map()
  const failures = [] // files that couldn't be parsed

  const load = (file) => {
    if (modules.has(file)) return modules.get(file)
    modules.set(file, null)
    if (!isCodeFile(file)) return null
    const text = host.read(file)
    if (text === null) return null
    let ast
    try {
      ast = parse(text, {
        sourceType: "unambiguous",
        errorRecovery: true,
        allowReturnOutsideFunction: true,
        plugins: [/\.(ts|mts)$/.test(file) ? null : "jsx", "typescript", "decorators-legacy"].filter(Boolean),
      })
    } catch (e) {
      failures.push({ file, line: e.loc?.line ?? 1, message: e.message })
      return null
    }
    const mod = { file, text, program: ast.program, ...buildTree(file, ast), exports: moduleExports(ast.program) }
    modules.set(file, mod)
    return mod
  }

  // --- where an import path leads ----------------------------------------------
  const json = new Map()
  const readJson = (path) => {
    if (json.has(path)) return json.get(path)
    let value = null
    const text = host.read(path)
    if (text !== null) {
      try {
        // tsconfig allows comments and trailing commas; so does this parser.
        value = literal(parseExpression(text.replace(/^\uFEFF/, "")))
      } catch {
        value = null
      }
    }
    json.set(path, value)
    return value
  }

  function aliasesIn(configPath, seen = new Set()) {
    if (seen.has(configPath)) return []
    seen.add(configPath)
    const config = readJson(configPath)
    if (!config) return []
    const dir = dirname(configPath)
    const out = []
    const { paths, baseUrl } = config.compilerOptions ?? {}
    if (paths) {
      const base = baseUrl ? join(dir, baseUrl) : dir
      for (const [pattern, targets] of Object.entries(paths)) {
        out.push({ pattern, targets: targets.map((t) => (t.startsWith("/") ? t : join(base, t))) })
      }
    }
    if (baseUrl) out.push({ pattern: "*", targets: [join(dir, baseUrl, "*")], soft: true })
    const withExtension = (p) => (/\.json$/.test(p) ? p : `${p}.json`)
    if (!paths) {
      for (const e of [config.extends ?? []].flat()) {
        if (e.startsWith(".")) out.push(...aliasesIn(withExtension(join(dir, e)), seen))
        else {
          for (const up of upwards(configPath)) {
            const p = withExtension(join(up, "node_modules", e))
            if (host.isFile(p)) {
              out.push(...aliasesIn(p, seen))
              break
            }
          }
        }
      }
    }
    for (const r of config.references ?? []) {
      const p = join(dir, r.path)
      out.push(...aliasesIn(/\.json$/.test(p) ? p : `${p}/tsconfig.json`, seen))
    }
    return out
  }
  const aliasCache = new Map()
  function aliasesFor(file) {
    for (const dir of upwards(file)) {
      for (const name of ["tsconfig.json", "jsconfig.json"]) {
        const path = join(dir, name)
        if (!host.isFile(path)) continue
        if (!aliasCache.has(path)) aliasCache.set(path, aliasesIn(path))
        return aliasCache.get(path)
      }
    }
    return []
  }

  const onDisk = (base) => {
    for (const e of EXTENSIONS) if (host.isFile(base + e)) return base + e
    // TypeScript lets `./x.js` mean `./x.ts`.
    const bare = base.replace(/\.(m|c)?jsx?$/, "")
    if (bare !== base) for (const e of [".tsx", ".ts", ".mts"]) if (host.isFile(bare + e)) return bare + e
    for (const i of INDEXES) if (host.isFile(base + i)) return base + i
    return null
  }

  const packageName = (spec) => spec.split("/").slice(0, spec.startsWith("@") ? 2 : 1).join("/")
  const DEP_FIELDS = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]
  function packageStatus(file, spec) {
    const name = packageName(spec)
    if (spec.startsWith("node:")) return "package"
    let listed = false
    for (const dir of upwards(file)) {
      const pkg = readJson(join(dir, "package.json"))
      if (pkg && DEP_FIELDS.some((f) => pkg[f]?.[name])) listed = true
    }
    for (const dir of upwards(file)) {
      const pkg = readJson(join(dir, "node_modules", name, "package.json"))
      if (!pkg) continue
      if (DEP_FIELDS.slice(0, 3).some((f) => pkg[f]?.[PACKAGE])) return "uses-mvds"
      break
    }
    return listed ? "package" : "unlisted"
  }

  const importCache = new Map()
  /** @returns {{ kind: "mvds"|"file"|"missing"|"package"|"unlisted"|"uses-mvds", file?: string, spec: string }} */
  function resolveImport(from, spec) {
    const key = `${from}\0${spec}`
    if (!importCache.has(key)) importCache.set(key, { spec, ...find(from, spec) })
    return importCache.get(key)
  }
  function find(from, spec) {
    spec = spec.replace(/\?.*$/, "")
    if (spec === PACKAGE) return { kind: "mvds" }
    if (spec.startsWith(`${PACKAGE}/`)) return { kind: /\.(css|json)$/.test(spec) ? "package" : "unlisted" }
    if (spec.startsWith(".")) {
      const file = onDisk(join(dirname(from), spec))
      return file ? { kind: "file", file } : { kind: "missing" }
    }
    let claimed = false
    for (const { pattern, targets, soft } of aliasesFor(from)) {
      const [head, tail] = pattern.split("*")
      const hit = pattern.includes("*") ? spec.startsWith(head) && spec.endsWith(tail) : spec === pattern
      if (!hit) continue
      const star = spec.slice(head.length, tail ? -tail.length : undefined)
      for (const t of targets) {
        const file = onDisk(t.replace("*", star))
        if (file) return { kind: "file", file }
      }
      if (!soft && pattern !== "*") claimed = true
    }
    const status = packageStatus(from, spec)
    return { kind: claimed && status === "unlisted" ? "missing" : status }
  }

  // --- what a name means -------------------------------------------------------
  // { kind: "mvds", name } | { kind: "local", binding } | { kind: "external" } |
  // { kind: "namespace", target } | { kind: "unresolved", why }
  const external = { kind: "external" }
  const unresolved = (why) => ({ kind: "unresolved", why })

  function fromTarget(target, name, seen = new Set()) {
    const { kind, spec } = target
    if (name === "*") return kind === "file" || kind === "mvds" ? { kind: "namespace", target } : fromTarget(target, "default", seen)
    if (kind === "mvds") {
      return names.has(name) ? { kind: "mvds", name } : unresolved(`${PACKAGE} has no component called ${name}`)
    }
    if (kind === "missing") return unresolved(`"${spec}" doesn't lead to a file`)
    if (kind === "unlisted") return unresolved(`"${spec}" matches no file, alias or listed dependency`)
    if (kind === "uses-mvds") return unresolved(`"${spec}" is a package that uses MVDS, so it may be passing on an MVDS component`)
    if (kind === "package") return external
    return exported(target.file, name, seen)
  }

  function exported(file, name, seen = new Set()) {
    const key = `${file}\0${name}`
    if (seen.has(key)) return unresolved(`${name} is exported in a circle`)
    seen.add(key)
    if (file in library && names.has(name)) return { kind: "mvds", name }
    const mod = load(file)
    if (!mod) return external // CSS, JSON, images, type declarations
    const e = mod.exports.named.get(name)
    if (e?.source) return fromTarget(resolveImport(file, e.source), e.name, seen)
    if (e?.node) return { kind: "local", binding: defaultBinding(mod, e.node) }
    if (e) {
      const b = mod.program.bindings?.get(e.local)
      return b ? resolveBinding(b, seen) : external
    }
    let doubt = null
    for (const s of mod.exports.stars) {
      const r = fromTarget(resolveImport(file, s), name, new Set(seen))
      if (r.kind === "unresolved") doubt ??= r
      else if (r.kind !== "external") return r
      else doubt ??= external
    }
    return doubt ?? unresolved(`${file} has no export called ${name}`)
  }

  function defaultBinding(mod, node) {
    return (node.binding ??= { name: "default", file: mod.file, kind: "default", node })
  }

  function resolveBinding(b, seen = new Set()) {
    if (b.kind === "import") return fromTarget(resolveImport(b.file, b.source), b.imported, seen)
    const local = { kind: "local", binding: b }
    if (b.kind !== "variable" || !b.node.init || !(b.path.whole || b.path.prop)) return local
    const init = unwrap(b.node.init)
    const resolved = (source, name) => fromTarget(resolveImport(b.file, source), name, seen)

    // `const UI = require("…")`, `const { Card } = await import("…")`, `require("…").Card`
    const call = init.type === "AwaitExpression" ? unwrap(init.argument) : init
    const direct = importedSource(call)
    if (direct) {
      call.followed = true
      return resolved(direct, b.path.prop ?? "*")
    }
    const picked = init.type === "MemberExpression" && !init.computed && b.path.whole ? importedSource(unwrap(init.object)) : null
    if (picked) {
      unwrap(init.object).followed = true
      return resolved(picked, init.property.name)
    }

    if (init.type === "Identifier" && b.constant) {
      const key = `${b.file}\0${b.name}\0${b.node.start}`
      const from = seen.has(key) ? null : lookup(b.node.parent, init.name)
      if (from && from !== b) {
        const r = resolveBinding(from, new Set(seen).add(key))
        if (b.path.whole) return r
        if (r.kind === "namespace") return fromTarget(r.target, b.path.prop, seen)
      }
      return local
    }

    const lazy = b.path.whole ? lazyImport(init) : null
    if (lazy) {
      lazy.node.followed = true
      return resolved(lazy.source, lazy.name)
    }
    return local
  }

  /** Has this `import()` or `require()` been traced to the names it brings in? */
  function isFollowed(mod, node) {
    for (let n = node.parent; n && !node.followed; n = n.parent) {
      if (n.type !== "VariableDeclarator") continue
      const names = []
      patternNames(n.id, { whole: true }, names)
      for (const { id } of names) resolveBinding(lookup(n, id.name))
      break
    }
    return !!node.followed
  }

  /** Can a file hand on an MVDS component? */
  function exportsMvds(file, seen = new Set()) {
    if (seen.has(file)) return false
    seen.add(file)
    const mod = load(file)
    if (!mod) return false
    if (file in library) return true
    for (const name of mod.exports.named.keys()) if (exported(file, name).kind === "mvds") return true
    return mod.exports.stars.some((s) => {
      const t = resolveImport(file, s)
      return t.kind === "mvds" || t.kind === "uses-mvds" || (t.kind === "file" && exportsMvds(t.file, seen))
    })
  }

  function resolveName(node, name) {
    const b = lookup(node, name)
    return b ? resolveBinding(b) : external
  }

  /** `UI.Card`, given what `UI` is. */
  function resolveMember(object, name) {
    if (object.kind === "namespace") return fromTarget(object.target, name)
    if (object.kind === "unresolved" || object.kind === "opaque") return object
    // A member of something local could be anything. A context's two are known.
    if (object.kind === "local" && name !== "Provider" && name !== "Consumer") return { kind: "opaque", name: `${object.binding.name}.${name}` }
    return external
  }

  /** What a JSX tag is. Adds `dom` and `opaque` (local, but can't be read) to the kinds above. */
  function resolveTag(tag) {
    if (tag.type === "JSXIdentifier") {
      return /^[a-z]/.test(tag.name) ? { kind: "dom" } : resolveName(tag, tag.name)
    }
    if (tag.type === "JSXMemberExpression") {
      const object = tag.object.type === "JSXIdentifier" ? resolveName(tag, tag.object.name) : resolveTag(tag.object)
      return resolveMember(object, tag.property.name)
    }
    return { kind: "dom" }
  }

  for (const f of files) load(f)
  return { load, modules, failures, files, resolveImport, isFollowed, exportsMvds, resolveBinding, resolveMember, resolveName, resolveTag }
}

/** The path in `import("…")` or `require("…")`, or null. */
function importedSource(node) {
  let source = null
  if (node?.type === "ImportExpression") source = node.source
  else if (node?.type === "CallExpression" && (node.callee.type === "Import" || node.callee.name === "require")) source = node.arguments[0]
  return source?.type === "StringLiteral" ? source.value : null
}

/**
 * `lazy(() => import("./x"))`, with or without `.then((m) => m.Name)`. Null for
 * anything else, and the import is then reported if it could bring in MVDS.
 */
function lazyImport(init) {
  if (init?.type !== "CallExpression") return null
  const loader = unwrap(init.arguments[0])
  if (!isFunction(loader)) return null
  const result = (fn) =>
    unwrap(fn?.body?.type === "BlockStatement" ? (fn.body.body.length === 1 ? fn.body.body[0].argument : null) : fn?.body)
  let call = result(loader)
  if (call?.type === "AwaitExpression") call = unwrap(call.argument)
  let name = "default"
  if (call?.type === "CallExpression" && call.callee.property?.name === "then") {
    const then = unwrap(call.arguments[0])
    let picked = result(then)
    if (picked?.type === "ObjectExpression") picked = unwrap(picked.properties.find((p) => keyName(p) === "default")?.value)
    const param = then?.params?.[0]
    if (picked?.type === "MemberExpression" && !picked.computed && picked.object.name === param?.name) name = picked.property.name
    else if (picked?.type === "Identifier" && param?.type === "ObjectPattern") {
      const names = []
      patternNames(param, { whole: true }, names)
      name = names.find((n) => n.id.name === picked.name)?.path.prop
    } else return null
    call = unwrap(call.callee.object)
  }
  const source = importedSource(call)
  return source && name ? { source, name, node: call } : null
}

/** A JSON-shaped literal, from its syntax tree. */
function literal(n) {
  if (n.type === "ObjectExpression") return Object.fromEntries(n.properties.map((p) => [keyName(p), literal(p.value)]))
  if (n.type === "ArrayExpression") return n.elements.map(literal)
  return n.type === "NullLiteral" ? null : n.value
}
