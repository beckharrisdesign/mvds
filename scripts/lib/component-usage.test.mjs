// The check's job is to never pass a use it couldn't check, so most cases here
// are ways to slip past it: another import shape, a wrapper, a spread, a value.
// They assert on what it said, because an exit code can't tell a finding from a
// crash.
import { describe, expect, it } from "vitest"
import { components } from "../../components.config.mjs"
import { checkUsage, formatFinding } from "./component-usage.mjs"

const usage = Object.fromEntries(
  Object.values(components).flatMap((m) => m.usage).map(({ component, ...rest }) => [component, rest])
)
const PKG = "@beckharrisdesign/mvds"
const PACKAGE_JSON = JSON.stringify({ dependencies: { [PKG]: "1", react: "1", other: "1" } })

function run(files, over = {}) {
  const all = { "package.json": PACKAGE_JSON, ...files }
  const host = { read: (p) => all[p] ?? null, isFile: (p) => p in all }
  const r = checkUsage({ host, files: Object.keys(files).filter((f) => /\.[jt]sx?$/.test(f)), usage, ...over })
  return { ...r, lines: r.findings.map((f) => `${f.status} ${f.file}:${f.line} ${f.component}`), text: r.findings.map(formatFinding).join("\n") }
}
const names = Object.keys(usage).join(", ")
/** One page importing everything from the package. */
const page = (body, more = "") => run({ "app/page.tsx": `import { ${names} } from "${PKG}"\n${more}\nexport default function Page() { return (<main>${body}</main>) }` })
const statuses = (r) => r.findings.map((f) => f.status)

describe("each rule type, broken and followed", () => {
  it("inside: names the file, line, reason and fix", () => {
    const r = page("\n<CardDescription>Small print</CardDescription>")
    expect(r.lines).toEqual(["violation app/page.tsx:4 CardDescription"])
    expect(r.text).toMatch(/Needs a Card around it\. It's the supporting line of a card/)
    expect(r.text).toMatch(/→ Use <p className="text-small text-muted-foreground"> for small muted text/)
    expect(page("<Card><CardHeader><CardDescription>x</CardDescription></CardHeader></Card>").findings).toEqual([])
  })

  it("inside: any of several parents will do", () => {
    const table = (row) => `<TableScrollRegion label="t"><Table><TableHeader><TableRow><TableHead>a</TableHead></TableRow></TableHeader><TableBody>${row}</TableBody></Table></TableScrollRegion>`
    expect(page(table("<TableRow><TableCell>1</TableCell></TableRow>")).findings).toEqual([])
    expect(page("<TableRow />").text).toMatch(/Needs a TableHeader or TableBody around it/)
  })

  it("parts: a missing one is named, and each is needed", () => {
    expect(page("<RadioGroup><p>none</p></RadioGroup>").text).toMatch(/RadioGroup {2}violation\n {2}Needs a RadioGroupItem inside it/)
    const r = page("<Select><SelectTrigger><SelectValue /></SelectTrigger></Select>")
    expect(r.findings.map((f) => f.message)).toEqual(["Needs a SelectContent inside it."])
    expect(page("<RadioGroup>{items.map((i) => <RadioGroupItem key={i} value={i} />)}</RadioGroup>").findings).toEqual([])
  })

  it("props.disallow, and `when` lifting it", () => {
    expect(page("<Card onClick={go}>x</Card>").text).toMatch(/Card {2}violation\n {2}Can't take onClick/)
    expect(page("<Badge onClick={go}>x</Badge>").text).toMatch(/Badge {2}violation/)
    expect(page("<Badge asChild onClick={go}><button>x</button></Badge>").findings).toEqual([])
    expect(page("<Badge asChild={false} onClick={go}>x</Badge>").lines).toHaveLength(1)
    expect(statuses(page("<Badge asChild={maybe()} onClick={go}>x</Badge>"))).toEqual(["unproven"])
    expect(page("<Card onClick={undefined}>x</Card>").findings).toEqual([])
  })

  it("props.allow: values, both sides of a condition, and responsive objects", () => {
    expect(page('<Input type="checkbox" />').text).toMatch(/Can't take type="checkbox"/)
    expect(page('<Input type={show ? "text" : "password"} />').findings).toEqual([])
    expect(page('<Input type={show ? "text" : "radio"} />').text).toMatch(/type="radio"/)
    expect(statuses(page("<Input type={kind} />", "let kind = pick()"))).toEqual(["unproven"])
    expect(page("<Grid cols={12} />").findings).toEqual([])
    expect(page("<Grid cols={16} />").text).toMatch(/Can't take cols=16/)
    expect(page("<Grid cols={{ base: 4, lg: 16 }} />").text).toMatch(/Can't take cols=16/)
    expect(page("<Grid><GridItem span={13} /></Grid>").text).toMatch(/span=13/)
    expect(page("{[2, 3].map((n) => <Grid key={n} cols={n} />)}").findings).toEqual([])
    expect(page("{[2, 13].map((n) => <Grid key={n} cols={n} />)}").text).toMatch(/cols=13/)
  })
})

describe("the same mistake through every import shape", () => {
  const bad = (importLine, tag = "CardDescription") => `${importLine}\nexport default () => <${tag}>x</${tag}>`
  const alias = (paths) => JSON.stringify({ compilerOptions: { paths } })
  const lib = { library: components }
  const card = { "src/components/ui/card.tsx": "export function CardDescription() { return <p /> }" }

  it.each([
    ["the npm package", { "a.tsx": bad(`import { CardDescription } from "${PKG}"`) }],
    ["a renamed import", { "a.tsx": bad(`import { CardDescription as Muted } from "${PKG}"`, "Muted") }],
    ["a namespace", { "a.tsx": bad(`import * as UI from "${PKG}"`, "UI.CardDescription") }],
    ["a renamed re-export", { "a.tsx": bad('import { Muted } from "./ui"', "Muted"), "ui.ts": `export { CardDescription as Muted } from "${PKG}"` }],
    ["a star barrel", { "a.tsx": bad('import { CardDescription } from "./ui"'), "ui/index.ts": `export * from "./all"`, "ui/all.ts": `export * from "${PKG}"` }],
    ["a namespace re-export", { "a.tsx": bad('import { UI } from "./ui"', "UI.CardDescription"), "ui.ts": `export * as UI from "${PKG}"` }],
    ["import then export", { "a.tsx": bad('import { Muted } from "./ui"', "Muted"), "ui.ts": `import { CardDescription } from "${PKG}"\nexport { CardDescription as Muted }` }],
    ["the @/ alias", { "a.tsx": bad('import { CardDescription } from "@/ui"'), "src/ui.ts": `export * from "${PKG}"`, "tsconfig.json": alias({ "@/*": ["./src/*"] }) }],
    ["another alias, from an extended config with comments", { "app/a.tsx": bad('import { CardDescription } from "~ui"'), "src/ui.ts": `export * from "${PKG}"`, "app/tsconfig.json": '{ "extends": "../base", /* note */ }', "base.json": alias({ "~ui": ["./src/ui.ts"] }) }],
  ])("%s", (_, files) => {
    const r = run(files)
    expect(r.uses).toBe(1)
    expect(r.findings.map((f) => [f.status, f.message])).toEqual([["violation", "Needs a Card around it."]])
  })

  it.each([
    ["a relative path", { ...card, "src/a.tsx": bad('import { CardDescription } from "./components/ui/card"') }],
    ["the @/ alias", { ...card, "src/a.tsx": bad('import { CardDescription } from "@/components/ui/card"'), "tsconfig.json": alias({ "@/*": ["./src/*"] }) }],
  ])("inside MVDS, %s", (_, files) => {
    expect(run(files, lib).lines).toEqual(["violation src/a.tsx:2 CardDescription"])
  })
})

describe("imports that can't be traced are unresolved", () => {
  it("an alias the project doesn't define", () => {
    const r = run({ "a.tsx": 'import { CardDescription } from "#ds"\nexport default () => <CardDescription />' })
    expect(r.lines).toEqual(["unresolved a.tsx:2 CardDescription"])
    expect(r.text).toMatch(/"#ds" matches no file, alias or listed dependency/)
  })

  it("a path that doesn't exist, whether imported or re-exported", () => {
    const r = run({ "a.tsx": 'import { Card } from "./gone"\nexport { X } from "./gone-too"\nexport default () => <Card />' })
    expect(r.lines).toEqual(["unresolved a.tsx:1 ./gone", "unresolved a.tsx:2 ./gone-too"])
  })

  it("a name the package or a file doesn't have", () => {
    expect(run({ "a.tsx": `import { Cord } from "${PKG}"\nexport default () => <Cord />` }).text).toMatch(/has no component called Cord/)
    expect(run({ "a.tsx": 'import { Nope } from "./b"\nexport default () => <Nope />', "b.ts": "export const x = 1" }).text).toMatch(/b\.ts has no export called Nope/)
  })

  it("a dependency that itself uses MVDS", () => {
    const files = { "a.tsx": 'import { Muted } from "other"\nexport default () => <Muted />', "node_modules/other/package.json": JSON.stringify({ peerDependencies: { [PKG]: "1" } }) }
    expect(run(files).text).toMatch(/"other" is a package that uses MVDS/)
    delete files["node_modules/other/package.json"]
    expect(run(files).findings).toEqual([])
  })

  it("a file that can't be parsed", () => {
    expect(run({ "a.tsx": "export default () => <Card" }).lines[0]).toMatch(/^unresolved a\.tsx:1/)
  })

  it("a kind of file the check can't read, if it uses MVDS", () => {
    const mdx = (more) => run({ "a.mdx": `import { Card } from "${PKG}"\n<Card onClick={x} />\n${more}` }, { files: ["a.mdx"] })
    expect(mdx("").lines).toEqual(["unresolved a.mdx:1 (file)"])
    expect(mdx("{/* mvds-allow component-usage — docs page, checked by eye */}").findings).toEqual([])
  })

  it("nothing found where the text says there should be: the check reports itself", () => {
    const r = run({ "a.tsx": `/*\nimport { Card } from "${PKG}"\n<Card />\n*/` })
    expect(r.uses).toBe(0)
    expect(r.text).toMatch(/none were found\. The check itself is broken/)
  })

  it("an app with no MVDS components passes with 0 uses", () => {
    expect(run({ "a.tsx": 'import { Card } from "other"\nexport default () => <Card onClick={x} />' })).toMatchObject({ uses: 0, findings: [] })
  })
})

describe("local wrappers", () => {
  const option = 'function Option({ value }) { return <label><RadioGroupItem value={value} /></label> }'

  it("a part in a wrapper passes when every use is inside the parent", () => {
    expect(page('<RadioGroup><Option value="a" /></RadioGroup>', option).findings).toEqual([])
  })

  it("and names the caller when one isn't", () => {
    const r = page('<RadioGroup><Option value="a" /></RadioGroup>\n<Option value="b" />', option)
    expect(r.lines).toEqual(["violation app/page.tsx:2 RadioGroupItem"])
    expect(r.text).toMatch(/The use to look at is app\/page\.tsx:4/)
    expect(r.findings[0].related).toEqual({ file: "app/page.tsx", line: 4 })
  })

  it("follows a wrapper across files, through memo and a lazy import", () => {
    const files = (body) => ({
      "Option.tsx": `import { memo } from "react"\nimport { RadioGroupItem } from "${PKG}"\nfunction Option() { return <RadioGroupItem value="a" /> }\nexport default memo(Option)`,
      "a.tsx": `import { lazy } from "react"\nimport { RadioGroup } from "${PKG}"\nconst Lazy = lazy(() => import("./Option"))\nexport default () => ${body}`,
    })
    expect(run(files("<RadioGroup><Lazy /></RadioGroup>")).findings).toEqual([])
    expect(run(files("<div><Lazy /></div>")).lines).toEqual(["violation Option.tsx:3 RadioGroupItem"])
  })

  it("a wrapper that supplies the parent counts, however children get there", () => {
    for (const panel of [
      "function Panel({ children }) { return <Card>{children}</Card> }",
      "const Panel = (props) => <Card>{props.children}</Card>",
      "const Panel = (props) => <Card {...props} />",
      "const Panel = ({ tone, ...rest }) => <Card {...rest} />",
      "const Panel = ({ children }) => { const body = <div>{children}</div>; return <Card>{body}</Card> }",
      "const Inner = ({ children }) => <Card>{children}</Card>\nconst Panel = ({ children }) => <Inner>{children}</Inner>",
    ]) {
      expect(page("<Panel><CardTitle>x</CardTitle></Panel>", panel).findings, panel).toEqual([])
    }
  })

  it("but not when it renders children somewhere else", () => {
    const panel = "const Panel = ({ children }) => <><Card>fixed</Card><div>{children}</div></>"
    expect(statuses(page("<Panel><CardTitle>x</CardTitle></Panel>", panel))).toEqual(["violation"])
    const either = "const Panel = ({ children, flat }) => flat ? <div>{children}</div> : <Card>{children}</Card>"
    expect(statuses(page("<Panel><CardTitle>x</CardTitle></Panel>", either))).toEqual(["violation"])
  })

  it("follows JSX in other props to where the wrapper puts it", () => {
    const panel = "const Panel = ({ title, aside }) => <div><Card>{title}</Card>{aside}</div>"
    expect(page("<Panel title={<CardTitle>x</CardTitle>} />", panel).findings).toEqual([])
    expect(statuses(page("<Panel aside={<CardTitle>x</CardTitle>} />", panel))).toEqual(["violation"])
    expect(statuses(page("<Panel other={<CardTitle>x</CardTitle>} />", panel))).toEqual(["unproven"])
  })

  it("a wrapper nobody uses in the files checked is unproven", () => {
    const r = run({ "a.tsx": `import { CardTitle } from "${PKG}"\nexport function Heading() { return <CardTitle>x</CardTitle> }` })
    expect(statuses(r)).toEqual(["unproven"])
    expect(r.text).toMatch(/Heading \(a\.tsx:2\) is exported but never used/)
    expect(r.text).toMatch(/mvds-allow component-usage — <reason>/)
  })

  it("reads a wrapper outside the folders checked, and tells the caller what is wrong in it", () => {
    const files = {
      "app/a.tsx": `import { CardTitle } from "${PKG}"\nimport { Panel } from "../lib/panel"\nexport default () => <Panel><CardTitle>x</CardTitle></Panel>`,
      "lib/panel.tsx": `import { Card, CardFooter } from "${PKG}"\nexport const Panel = ({ children }) => <><CardFooter /><Card>{children}</Card></>`,
    }
    const r = run(files, { files: ["app/a.tsx"] })
    expect(r.uses).toBe(1)
    expect(r.lines).toEqual(["violation app/a.tsx:3 CardFooter"]) // not the CardTitle
    expect(r.text).toMatch(/It's rendered by lib\/panel\.tsx:2, which this line uses/)
    expect(run(files).lines).toEqual(["violation lib/panel.tsx:2 CardFooter"])
  })

  it("a wrapper passed as a value is unproven", () => {
    const r = page("<Card><List render={Heading} /></Card>", "function Heading() { return <CardTitle>x</CardTitle> }\nconst List = ({ render: R }) => <R />")
    expect(statuses(r)).toEqual(["unproven"])
    expect(r.text).toMatch(/Heading is passed as a value/)
  })

  it("parts: looks inside wrappers, and asks callers for {children}", () => {
    expect(page('<RadioGroup><Option value="a" /></RadioGroup>', option).findings).toEqual([])
    const group = "function Group({ children }) { return <RadioGroup>{children}</RadioGroup> }"
    expect(page('<Group><RadioGroupItem value="a" /></Group>', group).findings).toEqual([])
    const bad = page("<Group><p>none</p></Group>", group)
    expect(statuses(bad)).toEqual(["violation"])
    expect(bad.text).toMatch(/The use to look at is app\/page\.tsx:3/)
    const items = "function Group({ items }) { return <RadioGroup>{items}</RadioGroup> }"
    expect(page('<Group items={<RadioGroupItem value="a" />} />', items).findings).toEqual([])
    expect(statuses(run({ "a.tsx": `import { RadioGroup } from "${PKG}"\nexport ${group}` }))).toEqual(["unproven"])
    const spread = "function Group(props) { return <RadioGroup {...props} /> }"
    expect(page('<Group><RadioGroupItem value="a" /></Group>', spread).findings).toEqual([])
  })

  it("parts: ones that are never drawn don't count", () => {
    expect(statuses(page("<RadioGroup><button onClick={() => show(<RadioGroupItem />)} /></RadioGroup>"))).toContain("violation")
    const r = page('<RadioGroup><Box extra={<RadioGroupItem value="a" />} /></RadioGroup>', "const Box = ({ label }) => <p>{label}</p>")
    expect(r.findings.find((f) => f.component === "RadioGroup")?.status).toBe("violation")
    // A wrapper that draws a prop hasn't drawn the part just because it could.
    const text = "const Box = ({ label }) => <p>{label}</p>"
    expect(statuses(page('<RadioGroup><Box label="a" /></RadioGroup>', text))).toEqual(["violation"])
    expect(page('<RadioGroup><Box label={<RadioGroupItem value="a" />} /></RadioGroup>', text).findings).toEqual([])
    const self = "function Group({ children, n }) { return <RadioGroup>{children}{n && <Group>{children}</Group>}</RadioGroup> }"
    expect(statuses(page("<Group><p /></Group>", self))).toEqual(["violation"])
    expect(page("<Group><RadioGroupItem /></Group>", self).findings).toEqual([])
  })

  it("class components, direct calls and hooks that return JSX are followed or reported, never passed", () => {
    const cls = "class Box extends React.Component { render() { return <CardTitle>x</CardTitle> } }"
    expect(page("<Card><Box /></Card>", cls).findings).toEqual([])
    expect(statuses(page("<Box />", cls))).toEqual(["violation"])
    const slot = "class Box extends React.Component { render() { return <Card>{this.props.children}</Card> } }"
    expect(statuses(page("<Box><CardTitle>x</CardTitle></Box>", slot))).toEqual(["unproven"])
    const hook = "function useTitle() { return <CardTitle>x</CardTitle> }"
    expect(statuses(page("<div>{useTitle()}</div>", hook))).toEqual(["violation"])
    expect(statuses(page("<Card>{useTitle().node}</Card>", "function useTitle() { return { node: <CardTitle>x</CardTitle> } }"))).toEqual(["unproven"])
  })

  it("a recursive wrapper doesn't hang or pass on its own say-so", () => {
    const tree = "function Tree({ n }) { return <div><CardTitle>x</CardTitle>{n && <Tree n={n - 1} />}</div> }"
    expect(statuses(page("<Tree n={2} />", tree))).toEqual(["violation"])
    expect(page("<Card><Tree n={2} /></Card>", tree).findings).toEqual([])
    expect(statuses(page("<p />", "function A() { return <A><CardTitle /></A> }"))).not.toEqual([])
  })
})

describe("JSX that isn't written in place", () => {
  it("in a variable, a reassigned variable, or a helper", () => {
    const inside = (setup, use) => run({ "a.tsx": `import { Card, CardTitle } from "${PKG}"\nexport default function P() { ${setup}; return ${use} }` })
    for (const [setup, name] of [
      ["const t = <CardTitle>x</CardTitle>", "t"],
      ["let t = null; if (a) t = <CardTitle>x</CardTitle>", "t"],
      ["const t = () => <CardTitle>x</CardTitle>", "t()"],
      ["function t() { return <CardTitle>x</CardTitle> }", "t()"],
    ]) {
      expect(inside(setup, `<Card>{${name}}</Card>`).findings, setup).toEqual([])
      expect(statuses(inside(setup, `<div>{${name}}</div>`)), setup).toEqual(["violation"])
    }
  })

  it("in state, in an object, or from an event handler is unproven", () => {
    expect(statuses(page("<Card>{x}</Card>", "const [x] = useState(<CardTitle>x</CardTitle>)"))).toEqual(["unproven"])
    expect(statuses(page("<Card>{x.map((c) => c.cell)}</Card>", "const x = [{ cell: <CardTitle>x</CardTitle> }]"))).toEqual(["unproven"])
    expect(statuses(page("<Card><button onClick={() => toast(<CardTitle>x</CardTitle>)} /></Card>"))).toEqual(["unproven"])
  })

  it("a component used as a value is unproven", () => {
    expect(page("{createElement(CardTitle)}").text).toMatch(/CardTitle {2}unproven\n {2}It's passed as a value/)
    expect(statuses(page("<X />", "const X = CardTitle"))).toEqual(["violation"]) // just another name
    expect(statuses(page("<X />", "let X = CardTitle"))).toEqual(["unproven"])
    expect(page("{createElement(Button)}").findings).toEqual([]) // no rules to break
  })

  it("names are read in their own scope", () => {
    const r = run({ "a.tsx": `import { Card, CardTitle } from "${PKG}"\nexport default function P({ Card }) { return <Card><CardTitle>x</CardTitle></Card> }` })
    expect(statuses(r)).toEqual(["unproven"]) // that Card could be anything
  })
})

describe("props that arrive through a spread", () => {
  const box = (sig, attrs) => `function Box(${sig}) { return <Input ${attrs} /> }`

  it("checks what each caller passes", () => {
    for (const f of [box("props", "{...props}"), box("{ label, ...rest }", "{...rest}"), box("{ type }", "type={type}"), box("props", "type={props.type}")]) {
      expect(page('<Box type="email" /><Box />', f).findings, f).toEqual([])
      const r = page('<Box type="email" />\n<Box type="radio" />', f)
      expect(r.text, f).toMatch(/Can't take type="radio"/)
      expect(r.text, f).toMatch(/The use to look at is app\/page\.tsx:4/)
    }
  })

  it("knows what a rest spread leaves out, what a default adds, and what comes last", () => {
    expect(page('<Box type="radio" />', box("{ type, ...rest }", "{...rest}")).findings).toEqual([])
    expect(page("<Box />", box('{ type = "radio" }', "type={type}")).text).toMatch(/type="radio"/)
    expect(page('<Box type="radio" />', box("props", '{...props} type="text"')).findings).toEqual([])
    expect(page('<Box type="radio" />', box("props", 'type="text" {...props}')).text).toMatch(/type="radio"/)
  })

  it("reads object literals, and calls anything else unproven", () => {
    expect(page("<Input {...o} />", 'const o = { type: "radio" }').text).toMatch(/type="radio"/)
    expect(page("<Card {...(on ? { onClick: go } : {})}>x</Card>").text).toMatch(/Can't take onClick/)
    const r = page('<Input {...register("name")} />')
    expect(statuses(r)).toEqual(["unproven"])
    expect(r.text).toMatch(/can't see what \{\.\.\.register\("name"\)\} passes/)
  })
})

describe("stories", () => {
  const story = (meta, body) => run({ "x.stories.tsx": `import { ${names} } from "${PKG}"\nconst meta = { ${meta} } satisfies Meta\nexport default meta\n${body}` })

  it("reads a story's own args, then the file's", () => {
    const render = "render: (args) => <Input {...args} />"
    expect(story(`component: Input, args: { placeholder: "x" }`, `export const A = { ${render} }`).findings).toEqual([])
    expect(story(`component: Input`, `export const A = { args: { type: "radio" }, ${render} }`).text).toMatch(/type="radio"/)
    expect(story(`component: Input, args: { type: "radio" }`, `export const A = { ${render} }`).text).toMatch(/type="radio"/)
    expect(story(`component: Input, args: { type: "radio" }`, `export const A = { args: { type: "text" }, ${render} }`).findings).toEqual([])
    expect(story(`component: Input, args: { type: "radio" }, ${render}`, "export const A = {}").text).toMatch(/type="radio"/)
  })

  it("counts a story that only gives component and args", () => {
    const r = story("component: Input", 'export const A = { args: { type: "radio" } }')
    expect(r.uses).toBe(1)
    expect(r.text).toMatch(/x\.stories\.tsx:4 {2}Input {2}violation/)
    expect(statuses(story("component: CardTitle", "export const A = {}"))).toEqual(["violation"])
  })

  it("a part alone in a story is a violation, unless a decorator may supply the parent", () => {
    const body = "export const A = { render: () => <RadioGroupItem /> }"
    expect(statuses(story("", body))).toEqual(["violation"])
    expect(statuses(story("decorators: [wrap]", body))).toEqual(["unproven"])
  })
})

describe("mvds-allow", () => {
  const allow = (comment) => page(`<CardTitle>{/* ${comment} */}x</CardTitle>\n<CardFooter />`)

  it("accepts one use with a reason, and leaves the rest failing", () => {
    expect(allow("mvds-allow component-usage — printed on its own").lines).toEqual(["violation app/page.tsx:4 CardFooter"])
  })

  it.each(["mvds-allow component-usage", "mvds-allow component-usage —", "mvds-allow", "mvds-allow no-margin-spacing — why"])("doesn't accept %s", (c) => {
    expect(allow(c).lines).toHaveLength(2)
  })

  it("says a reason is missing", () => {
    expect(allow("mvds-allow component-usage").text).toMatch(/needs a reason/)
  })
})
