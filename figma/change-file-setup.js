// Sets up a change's Figma file with everything MVDS Core has, on a
// `00 Components` page: every component, colour (light + dark), spacing step,
// radius and text style, all live from the library.
//
// HOW TO RUN: load the figma-use skill, then pass this whole file as the `code`
// of one `use_figma` call on the new file. It runs inside Figma, not Node.
// It returns { ok, missing, ... }; draw nothing until `ok` is true.
//
// It works by key, so nobody has to switch the library on by hand. It never
// edits an existing page: if `00 Components` is already there, it stops.
//
// Colours, spacing and radius are read from the library on each run. Component
// and text-style keys can't be listed from another file, so they live here:
// add a row when a component is added to MVDS Core.

const COLLECTIONS = {
  Tokens: "6744e24e379f88992105556e2e48d5f71e284dc4",
  Scales: "6138098e119700fdd8a5098c164339d101e9399b",
  "Customize Here": "bd84a311de12428524b08abbed6a1af8a9245a26",
}

// `show: "all"` lays out every variant; otherwise one instance, whose variants
// are a click away in Figma's right-hand panel.
const COMPONENTS = [
  { name: "Button", key: "e6fdb677ac68911e8c08d177a801bf9a6b0bce50", set: true, show: "all" },
  { name: "Badge", key: "925f5b9b84a29a3c47bda5a98ca98358fc452c8d", set: true, show: "all" },
  { name: "Switch", key: "b55c5c15c86ba2eaa2f26e55277ff6084dd34b1f", set: true, show: "all" },
  { name: "Checkbox", key: "c3b0f128e74b89c783a63b00f8a7adf2f61783bb", set: true, show: "all" },
  { name: "RadioGroupItem", key: "ee0db3f5e9a762e1fc60750e64df84d9888bcbaa", set: true, show: "all" },
  { name: "Label", key: "9688bb3ba50698078aaa104794ef366013737481" },
  { name: "Input", key: "deb142f50df737dc5b8cbc3867c6b48b096c3573", set: true, show: "all" },
  { name: "Select", key: "9743e0136d33386c1f124157d3ac93df7b062a93", set: true, show: "all" },
  { name: "Textarea", key: "60da27c04ff31b58911f1db4d1636a1364dba3bb" },
  { name: "Field", key: "a6f0f3cce083168fe7b9117ad426e0edd12e3b11", set: true, show: "all" },
  { name: "Dropzone", key: "55e6925c9e5ea32bcb9280a76435f46328bae04b", set: true, show: "all" },
  { name: "Callout", key: "b9ebdbd54c73a76b8a744f9f51784481d18915e5", set: true, show: "all" },
  { name: "Blockquote", key: "1a5d5cbc4625e4881033c78eb375c89d33a9255f" },
  { name: "Card", key: "c6b13ee42640e3e21cb17f17e1c5745c2752a0c2", set: true, show: "all" },
  { name: "Hero", key: "2433e8793665034195f9dc2c068178d591a3645c", set: true, show: "all" },
  { name: "MediaFrame", key: "c2cc8bcea0f5d8c82b775eb7f41d43a80987ac60", set: true, show: "all" },
  { name: "Table", key: "98b7c86edf475f2ea0f83c30b116723ae918e216", set: true },
  { name: "Section", key: "034ef8fb8d6bfc8819cc5f089c9bfdc9c0edeaa2", set: true },
  { name: "Chrome", key: "04dad14b0335a122db0f9115e98f56d37f38592e", set: true },
  { name: "Layer", key: "c639c04de35f797feec13a51d16e5543c9af9fbb", set: true },
]

const TEXT_STYLES = {
  Display: "3f28cb750fd2e5cdb3b1be548a8c021703f579b1",
  "Heading 1": "36cb15c693c99230cabf25b670b35d2fa603a907",
  "Heading 2": "bb3aab118105ef48b289553a4d1fc54eca2b3696",
  "Heading 3": "53e9d52b0c2ddfd943d505c57ef525525447b858",
  "Heading 4": "ecb0376966d151227caf3a419478049e70f9ae92",
  "Body Large": "f942407d9d8732af761c7a060df3a93f103f118f",
  Body: "e077770ac99e6e4888d6fea681e1c31c9dba153b",
  Small: "7382ccc2fe3a99df486b6728b166b1441d3cbb26",
  Caption: "5a4469ce20fc8690e7c6546cfb9b0173332ad53c",
}

const PAGE = "00 Components"
if (figma.root.children.some((p) => p.name === PAGE)) {
  return { ok: false, missing: [], stopped: `"${PAGE}" already exists; nothing was changed` }
}

// 1. Read and import everything BEFORE creating a page, so a failure leaves the
//    file untouched.
const missing = []
const attempt = async (label, fn) => {
  try {
    return await fn()
  } catch (e) {
    missing.push(`${label}: ${e.message || e}`)
    return null
  }
}
const vars = {}
const counts = {}
for (const [name, key] of Object.entries(COLLECTIONS)) {
  const listed = await attempt(`collection ${name}`, () =>
    figma.teamLibrary.getVariablesInLibraryCollectionAsync(key)
  )
  if (listed && !listed.length) missing.push(`collection ${name}: empty`)
  counts[name] = (listed || []).length
  await Promise.all(
    (listed || []).map(async (v) => {
      const got = await attempt(`variable ${v.name}`, () =>
        figma.variables.importVariableByKeyAsync(v.key)
      )
      if (got) vars[v.name] = got
    })
  )
}
const styles = {}
for (const [name, key] of Object.entries(TEXT_STYLES)) {
  const s = await attempt(`text style ${name}`, () => figma.importStyleByKeyAsync(key))
  if (s) {
    await figma.loadFontAsync(s.fontName)
    styles[name] = s
  }
}
const sources = []
for (const c of COMPONENTS) {
  const node = await attempt(`component ${c.name}`, () =>
    c.set ? figma.importComponentSetByKeyAsync(c.key) : figma.importComponentByKeyAsync(c.key)
  )
  if (node) sources.push({ ...c, node })
}
if (missing.length) return { ok: false, missing, stopped: "nothing was drawn" }

// 2. Draw. Auto layout everywhere; every gap, padding and fill is a variable.
const space = (n) => vars[`Spacing/space-${n}`]
const color = (n) => vars[`Color/${n}`]
const paint = (v) => [
  figma.variables.setBoundVariableForPaint(
    { type: "SOLID", color: { r: 0.5, g: 0.5, b: 0.5 } }, "color", v
  ),
]
const box = (parent, dir, name, gap, { pad, fill, wrap } = {}) => {
  const f = figma.createAutoLayout(dir, { name })
  f.fills = fill ? paint(fill) : []
  f.setBoundVariable("itemSpacing", space(gap))
  if (pad)
    for (const side of ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"])
      f.setBoundVariable(side, space(pad))
  if (parent) parent.appendChild(f)
  if (wrap) {
    f.layoutSizingHorizontal = "FILL"
    f.layoutWrap = "WRAP"
    f.setBoundVariable("counterAxisSpacing", space(gap))
  }
  return f
}
const write = async (parent, text, style, c = "foreground") => {
  const t = figma.createText()
  await t.setTextStyleIdAsync(styles[style].id)
  t.characters = text
  t.name = text
  t.fills = paint(color(c))
  parent.appendChild(t)
  return t
}

const page = figma.createPage()
page.name = PAGE
figma.root.insertChild(0, page)
await figma.setCurrentPageAsync(page)
const root = box(page, "HORIZONTAL", "MVDS Core", 64)
root.x = 0
root.y = 0
const board = async (title, note, width) => {
  const b = box(root, "VERTICAL", title, 48, { pad: 48, fill: color("background") })
  b.resize(width, 100)
  b.layoutSizingHorizontal = "FIXED"
  b.layoutSizingVertical = "HUG"
  const head = box(b, "VERTICAL", "Header", 8)
  await write(head, title, "Heading 2")
  await write(head, note, "Small", "muted-foreground")
  return b
}
const group = async (parent, title) => {
  const g = box(parent, "VERTICAL", title, 16)
  g.layoutSizingHorizontal = "FILL"
  await write(g, title, "Heading 4")
  return g
}

const comps = await board(
  "Components", "Live from MVDS Core. Copy these into your screens; change variants in the right-hand panel.", 1376
)
const placed = {}
for (const s of sources) {
  const g = await group(comps, s.name)
  const list = s.show === "all" ? s.node.children : [s.set ? s.node.defaultVariant : s.node]
  const row = box(g, "HORIZONTAL", `${s.name} instances`, 16, { wrap: true })
  for (const c of list) row.appendChild(c.createInstance())
  placed[s.name] = list.length
}

const colorNames = Object.keys(vars)
  .filter((n) => vars[n].resolvedType === "COLOR")
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
const tokens = await figma.variables.getVariableCollectionByIdAsync(
  color("background").variableCollectionId
)
for (const mode of tokens.modes) {
  const b = await board(`Colours: ${mode.name}`, "Bind these variables. Never paste a hex value.", 800)
  b.setExplicitVariableModeForCollection(tokens, mode.modeId)
  const grid = box(b, "HORIZONTAL", "Swatches", 16, { wrap: true })
  for (const n of colorNames) {
    const cell = box(grid, "VERTICAL", n, 8)
    cell.resize(160, 100)
    cell.layoutSizingHorizontal = "FIXED"
    cell.layoutSizingVertical = "HUG"
    const chip = figma.createFrame()
    chip.name = "Swatch"
    chip.fills = paint(vars[n])
    chip.strokes = paint(color("border"))
    cell.appendChild(chip)
    chip.layoutSizingHorizontal = "FILL"
    chip.setBoundVariable("height", space(48))
    await write(cell, n.replace("Color/", ""), "Caption")
  }
}

const scale = await board("Type, spacing and radius", "Text styles, the 8-grid and the corner sizes.", 800)
const type = await group(scale, "Text styles")
for (const n of Object.keys(styles)) await write(type, n, n)
const numberOf = (n) => Number(n.match(/(\d+)$/)[1])
const spacing = await group(scale, "Spacing")
for (const n of Object.keys(vars).filter((k) => k.startsWith("Spacing/")).sort((a, b) => numberOf(a) - numberOf(b))) {
  const row = box(spacing, "HORIZONTAL", n, 16)
  row.counterAxisAlignItems = "CENTER"
  const bar = figma.createFrame()
  bar.name = "Bar"
  bar.fills = paint(color("primary"))
  row.appendChild(bar)
  bar.setBoundVariable("width", vars[n])
  bar.setBoundVariable("height", space(16))
  await write(row, n.replace("Spacing/", ""), "Small")
}
const radius = await group(scale, "Radius")
const radii = box(radius, "HORIZONTAL", "Corners", 24, { wrap: true })
for (const n of Object.keys(vars).filter((k) => k.startsWith("Sizing/radius")).sort()) {
  const cell = box(radii, "VERTICAL", n, 8)
  const sq = figma.createFrame()
  sq.name = "Corner"
  sq.fills = paint(color("muted"))
  sq.strokes = paint(color("border"))
  cell.appendChild(sq)
  sq.setBoundVariable("width", space(64))
  sq.setBoundVariable("height", space(64))
  for (const corner of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"])
    sq.setBoundVariable(corner, vars[n])
  await write(cell, n.replace("Sizing/", ""), "Caption")
}

// 3. Check what was drawn, rather than trusting that it was.
for (const i of root.findAllWithCriteria({ types: ["INSTANCE"] })) {
  const main = await i.getMainComponentAsync()
  if (!main || !main.remote) missing.push(`${i.name}: not linked to MVDS Core`)
}
return {
  ok: missing.length === 0,
  missing,
  pageId: page.id,
  boards: root.children.map((b) => [b.name, b.id]),
  variables: counts,
  textStyles: Object.keys(styles).length,
  components: placed,
}
