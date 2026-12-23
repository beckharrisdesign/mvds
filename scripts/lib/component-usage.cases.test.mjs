// Ways real code gets past a check that only looks at the obvious. An independent
// review wrote most of these against the first version, which passed about forty
// it should have caught, flagged about forty it shouldn't, and crashed on two.
//
//   caught   breaks a rule: must be reported, as anything but clean
//   clean    correct code: must say nothing
//   unclear  correct, but the code hides it: may be unproven, never a violation
import { describe, expect, it } from "vitest"
import { components } from "../../components.config.mjs"
import { checkUsage, formatFinding } from "./component-usage.mjs"
import { gatherUsage } from "./usage-manifests.mjs"

const usage = gatherUsage(components)
const PKG = "@beckharrisdesign/mvds"
const PJ = JSON.stringify({ dependencies: { [PKG]: "1", react: "1", other: "1" } })
function run(files, over = {}) {
  const all = { "package.json": PJ, ...files }
  const host = { read: (p) => all[p] ?? null, isFile: (p) => p in all }
  return checkUsage({ host, files: Object.keys(files).filter((f) => /\.[jt]sx?$/.test(f)), usage, ...over })
}
const imp = `import { ${Object.keys(usage).join(", ")} } from "${PKG}"\n`
const T = "<CardTitle>x</CardTitle>"
const I = '<RadioGroupItem value="a" />'

/** One page, one file of code, one story file, or a whole project. */
const page = (body, more = "") => () =>
  run({ "app/page.tsx": `${imp}${more}\nexport default function Page() { return (<main>${body}</main>) }` })
const fnp = (code) => () => run({ "a.tsx": imp + code })
const st = (body) => () => run({ "x.stories.tsx": imp + body })
const f = (files, over) => () => run(files, over)

const CASES = [
  ["caught", "obj default then spread props", page('<Box />','function Box(props) { const p = { type: "radio", ...props }; return <Input {...p} /> }')],
  ["caught", "obj then conditional spread", page('<Input {...o} />','const o = { type: "radio", ...(dense ? { type: "text" } : {}) }')],
  ["caught", "card onClick then ...props obj", page('<Tile />','function Tile(props) { const p = { onClick: go, ...props }; return <Card {...p} /> }')],
  ["caught", "param reassigned", page('<Box />','function Box({ type }) { if (!type) type = "radio"; return <Input type={type} /> }')],
  ["caught", "props reassigned", page('<Box />','function Box(props) { props = { ...props, type: "radio" }; return <Input {...props} /> }')],
  ["caught", "const obj mutated", page('<Tile />','function Tile({ to }) { const attrs = {}; if (to) attrs.onClick = () => go(to); return <Card {...attrs}>x</Card> }')],
  ["caught", "rest mutated", page('<Tile />','function Tile({ to, ...rest }) { if (to) rest.onClick = () => go(to); return <Card {...rest}>x</Card> }')],
  ["caught", "Object.assign mutate", page('<Tile />','function Tile() { const attrs = {}; Object.assign(attrs, { onClick: go }); return <Card {...attrs}>x</Card> }')],
  ["caught", "defaultProps", page('<Box />','function Box(props) { return <Input {...props} /> }\nBox.defaultProps = { type: "radio" }')],
  ["caught", "require", f({"a.jsx":`const { Card } = require("${PKG}")\nmodule.exports = () => <Card onClick={go}>x</Card>`})],
  ["caught", "require namespace", f({"a.jsx":`const UI = require("${PKG}")\nmodule.exports = () => <UI.Card onClick={go}>x</UI.Card>`})],
  ["caught", "await import", f({"a.tsx":`export default async function P() { const { Card } = await import("${PKG}"); return <Card onClick={go}>x</Card> }`})],
  ["caught", "import equals", f({"a.tsx":`import UI = require("${PKG}")\nexport default () => <UI.Card onClick={go}>x</UI.Card>`})],
  ["caught", "lazy async block", f({"a.tsx":`import { lazy } from "react"\nconst Card = lazy(async () => { const m = await import("${PKG}"); return { default: m.Card } })\nexport default () => <Card onClick={go}>x</Card>`})],
  ["caught", "dynamic destructured then", f({"a.tsx":`import dynamic from "next/dynamic"\nconst Card = dynamic(() => import("${PKG}").then(({ Card }) => Card))\nexport default () => <Card onClick={go}>x</Card>`})],
  ["caught", "dynamic loader object", f({"a.tsx":`import dynamic from "next/dynamic"\nconst Card = dynamic({ loader: () => import("${PKG}").then((m) => m.Card) })\nexport default () => <Card onClick={go}>x</Card>`})],
  ["caught", "then block body local file w/ default", f({"b.tsx":`export { Card } from "${PKG}"\nexport default function Other() { return null }`,"a.tsx":`const Card = lazy(() => import("./b").then(({ Card }) => ({ default: Card })))\nexport default () => <Card onClick={go}>x</Card>`})],
  ["caught", "destructure local barrel ns", f({"ui.ts":`export * from "${PKG}"`,"a.tsx":`import * as UI from "./ui"\nconst { Card } = UI\nexport default () => <Card onClick={go}>x</Card>`})],
  ["caught", "computed ns local barrel", f({"ui.ts":`export * from "${PKG}"`,"a.tsx":`import * as UI from "./ui"\nexport default ({ n }) => { const C = UI[n]; return <C onClick={go}>x</C> }`})],
  ["caught", "subpath import", f({"a.tsx":`import { Card } from "${PKG}/card"\nexport default () => <Card onClick={go}>x</Card>`})],
  ["caught", "unscanned wrapper passes props", f({"app/a.tsx":`import { Tile } from "../lib/tile"\nexport default () => <Tile onClick={go}>x</Tile>`,"lib/tile.tsx":`import { Card } from "${PKG}"\nexport const Tile = (props) => <Card {...props} />`},{files:["app/a.tsx"]})],
  ["caught", "unscanned alias", f({"app/a.tsx":`import { Tile } from "../lib/tile"\nexport default () => <Tile onClick={go}>x</Tile>`,"lib/tile.tsx":`import { Card } from "${PKG}"\nexport const Tile = Card`},{files:["app/a.tsx"]})],
  ["caught", "unscanned part wrapper", f({"app/a.tsx":`import { Title } from "../lib/tile"\nexport default () => <Title />`,"lib/tile.tsx":`import { CardTitle } from "${PKG}"\nexport const Title = () => <CardTitle>x</CardTitle>`},{files:["app/a.tsx"]})],
  ["caught", "cloneElement override", page('<div>{cloneElement(<Card>x</Card>, { onClick: go })}</div>')],
  ["caught", "recursive attr before spread", page('<Tree n={1} />','function Tree(props) { return <><Input {...props} />{props.n && <Tree type="radio" {...props} n={0} />}</> }')],
  ["caught", "CSF: {...Base, args} with Base.render", st('export default { title: "x" }\nexport const Base = { args: { type: "text" }, render: (args) => <Input {...args} /> }\nexport const Radio = { ...Base, args: { ...Base.args, type: "radio" } }')],
  ["caught", "CSF: same, meta.component is Label", st('export default { component: Label }\nexport const Base = { render: (args) => <Input {...args} /> }\nexport const Radio = { ...Base, args: { type: "radio" } }')],
  ["caught", "CSF: meta render: Template", st('const Template = (args) => <Input {...args} />\nexport default { render: Template }\nexport const A = { args: { type: "radio" } }')],
  ["caught", "CSF: meta render inline fn no component", st('export default { render: (args) => <Input {...args} /> }\nexport const A = { args: { type: "radio" } }')],
  ["caught", "CSF: spread shared unexported", st('const radio = { args: { type: "radio" } }\nexport default { component: Input }\nexport const A = { ...radio }')],
  ["caught", "CSF: story helper fn", st('const story = (args) => ({ args })\nexport default { component: Input }\nexport const A = story({ type: "radio" })')],
  ["caught", "CSF2 bind component", st('const Template = (args) => <Input {...args} />\nexport default { component: Input }\nexport const A = Template.bind({})\nA.args = { type: "radio" }')],
  ["caught", "CSF: A.args assigned", st('export default { component: Input }\nexport const A = {}\nA.args = { type: "radio" }')],
  ["caught", "CSF: component UI.Input", f({"x.stories.tsx":`import * as UI from "${PKG}"\nexport default { component: UI.Input }\nexport const A = { args: { type: "radio" } }`})],
  ["caught", "CSF: component memo(Input)", st('export default { component: memo(Input) }\nexport const A = { args: { type: "radio" } }')],
  ["caught", "CSF: meta spread component", st('const base = { component: Input }\nexport default { ...base, title: "x" }\nexport const A = { args: { type: "radio" } }')],
  ["caught", "CSF factory", st('const meta = preview.meta({ component: Input })\nexport const A = meta.story({ args: { type: "radio" } })')],
  ["caught", "CSF: meta.component + meta.render uses args", st('export default { component: Input, args: { type: "text" }, render: (a) => <Input {...a} /> }\nexport const A = { ...B, args: { type: "radio" } }')],
  ["caught", "CSF: exports via Object.assign", st('export default { component: Input }\nconst A = { args: {} }\nexport const B = Object.assign({}, A, { args: { type: "radio" } })')],
  ["caught", "whole props passed to helper", page(`<Panel>${T}</Panel>`,'const aside = (p) => <div>{p.children}</div>\nconst Panel = (props) => <><Card>{props.children}</Card>{aside(props)}</>')],
  ["caught", "switch returns one bad", page('<Panel kind="b">'+T+'</Panel>','function Panel({ kind, children }) { switch (kind) { case "a": return <Card>{children}</Card>; default: return <div>{children}</div> } }')],
  ["caught", "early return bad", page('<Tile />','function Tile({ on }) { if (!on) return <CardTitle>x</CardTitle>; return <Card><CardTitle>y</CardTitle></Card> }')],
  ["caught", "renamed prop", page('<Box kind="radio" />','function Box({ kind: type, ...rest }) { return <Input type={type} {...rest} /> }')],
  ["caught", "destructured later", page('<Box type="radio" />','function Box(props) { const { type } = props; return <Input type={type} /> }')],
  ["caught", "rest later", page('<Box type="radio" />','function Box(props) { const { label, ...rest } = props; return <Input {...rest} /> }')],
  ["caught", "createElement", page('{createElement(Card, { onClick: go })}')],
  ["caught", "HOC", page('<Field type="radio" />','const Base = (p) => <Input {...p} />\nconst Field = withLabel(Base)')],
  ["caught", "observer wrapper prop", page('<Field type="radio" />','const Field = observer((p) => <Input {...p} />)')],
  ["caught", "class wrapper props", page('<Field type="radio" />','class Field extends React.Component { render() { return <Input {...this.props} /> } }')],
  ["caught", "portal out", page('<Card>x</Card>{createPortal('+T+', document.body)}')],
  ["caught", "useMemo bad", fnp('export default function P() { const t = useMemo(() => <CardTitle>x</CardTitle>, []); return <div>{t}</div> }')],
  ["caught", "as prop", page('<Tile onClick={go} />','const Tile = ({ as: C = Card, ...rest }) => <C {...rest} />')],
  ["caught", "object of components", page('<UI.Tile onClick={go} />','const UI = { Tile: (p) => <Card {...p} /> }')],
  ["caught", "static compound prop", page('<Panel.Field type="radio" />','function Panel({ children }) { return <Card>{children}</Card> }\nPanel.Field = (p) => <Input {...p} />')],
  ["caught", "namespaced local file wrapper", f({"w.tsx":`import { Input } from "${PKG}"\nexport const Field = (p) => <Input {...p} />`,"a.tsx":`import * as W from "./w"\nexport default () => <W.Field type="radio" />`})],
  ["caught", "for-of spread crash", fnp('export default function P({ fields }) { const out = []; for (const f of fields) out.push(<Input {...f} />); return <div>{out}</div> }')],
  ["caught", "for-of rest crash", fnp('export default function P({ fields }) { const out = []; for (const { id, ...f } of fields) out.push(<Input key={id} {...f} />); return <div>{out}</div> }')],
  ["clean", "guard: if (!children) return null", page(`<Panel>${T}</Panel>`,'function Panel({ children }) { if (!children) return null; return <Card>{children}</Card> }')],
  ["clean", "title && inside div", page(`<Panel head={${T}} />`,'const Panel = ({ head }) => <div>{head && <Card>{head}</Card>}</div>')],
  ["clean", "var tested then rendered", fnp('export default function P({ a }) { const t = a ? <CardTitle>x</CardTitle> : null; return <div>{t && <Card>{t}</Card>}</div> }')],
  ["clean", "effect deps", page(`<Panel>${T}</Panel>`,'function Panel({ children }) { useEffect(() => { measure() }, [children]); return <Card>{children}</Card> }')],
  ["clean", "Children.count const", page(`<Panel>${T}</Panel>`,'function Panel({ children }) { const n = Children.count(children); return <Card data-n={n}>{children}</Card> }')],
  ["clean", "spread props overridden by children", page(`<Panel>${T}</Panel>`,'const Panel = (props) => <div {...props}><Card>{props.children}</Card></div>')],
  ["clean", "rows.push", fnp('export default function P({ items }) { const rows = []; for (const i of items) rows.push(<TableRow><TableCell>{i}</TableCell></TableRow>); return <TableScrollRegion label="t"><Table><TableHeader /><TableBody>{rows}</TableBody></Table></TableScrollRegion> }')],
  ["clean", "items.push parts", fnp('export default function P({ o }) { const items = []; o.forEach((v) => items.push(<RadioGroupItem value={v} />)); return <RadioGroup>{items}</RadioGroup> }')],
  ["clean", "array unshift/index", fnp('export default function P({ o }) { const items = []; items[0] = <RadioGroupItem value="a" />; return <RadioGroup>{items}</RadioGroup> }')],
  ["unclear", "class renderBody()", page('<Box />','class Box extends React.Component { renderBody() { return <CardContent>x</CardContent> } render() { return <Card>{this.renderBody()}</Card> } }')],
  ["unclear", "class arrow property", page('<Box />','class Box extends React.Component { body = () => <CardContent>x</CardContent>; render() { return <Card>{this.body()}</Card> } }')],
  ["unclear", "class RadioGroup this.props.children", page(`<G>${I}</G>`,'class G extends React.Component { render() { return <RadioGroup>{this.props.children}</RadioGroup> } }')],
  ["clean", "children destructured later (parts)", page(`<G>${I}</G>`,'function G(props) { const { children, label } = props; return <RadioGroup aria-label={label}>{children}</RadioGroup> }')],
  ["clean", "children destructured later (inside)", page(`<G>${T}</G>`,'function G(props) { const { children } = props; return <Card>{children}</Card> }')],
  ["clean", "rest later spread holds", page(`<G>${I}</G>`,'function G(props) { const { label, ...rest } = props; return <RadioGroup aria-label={label} {...rest} /> }')],
  ["clean", "props spread onto inner div", page(`<G>${I}</G>`,'const G = (props) => <RadioGroup><div {...props} /></RadioGroup>')],
  ["unclear", "children default JSX", page('<G />','const G = ({ children = <RadioGroupItem value="a" /> }) => <RadioGroup>{children}</RadioGroup>')],
  ["unclear", "title default JSX", page('<G />','const G = ({ title = <CardTitle>x</CardTitle> }) => <Card>{title}</Card>')],
  ["unclear", "helper(items) index0", page(`{group(${I})}`,'const group = (items) => <RadioGroup>{items}</RadioGroup>')],
  ["unclear", "helper(label, items)", page(`{group("x", ${I})}`,'const group = (label, items) => <RadioGroup aria-label={label}>{items}</RadioGroup>')],
  ["unclear", "observer wrapper children", page(`<Panel>${T}</Panel>`,'const Panel = observer(({ children }) => <Card>{children}</Card>)')],
  ["unclear", "observer part contents", page('<RadioGroup><Opts /></RadioGroup>','const Opts = observer(() => <RadioGroupItem value="a" />)')],
  ["clean", "Object.assign compound root", page(`<Panel>${T}</Panel>`,'const Root = ({ children }) => <Card>{children}</Card>\nconst Panel = Object.assign(Root, { Sep: () => <hr /> })')],
  ["unclear", "Object.assign member supplies parent", page(`<Panel.Box>${T}</Panel.Box>`,'const Box = ({ children }) => <Card>{children}</Card>\nconst Panel = Object.assign(() => null, { Box })')],
  ["unclear", "static member supplies parent", page(`<Panel.Box>${T}</Panel.Box>`,'function Panel() { return null }\nPanel.Box = ({ children }) => <Card>{children}</Card>')],
  ["unclear", "object ns supplies parent", page(`<UI.Box>${T}</UI.Box>`,'const UI = { Box: ({ children }) => <Card>{children}</Card> }')],
  ["unclear", "HOC result supplies parent", page(`<Panel>${T}</Panel>`,'const Root = ({ children }) => <Card>{children}</Card>\nconst Panel = withTheme(Root)')],
  ["clean", "forwardRef generic", page(`<Panel>${T}</Panel>`,'const Panel = React.forwardRef<HTMLDivElement, Props>(({ children, ...rest }, ref) => <Card ref={ref} {...rest}>{children}</Card>)\nPanel.displayName = "Panel"')],
  ["clean", "asChild correlated callers", page('<Tag asChild onClick={go}><button>x</button></Tag><Tag>y</Tag>','const Tag = ({ asChild, onClick, children }) => <Badge asChild={asChild} onClick={onClick}>{children}</Badge>')],
  ["clean", "asChild correlated spread", page('<Tag asChild onClick={go}><button>x</button></Tag><Tag>y</Tag>','const Tag = (props) => <Badge {...props} />')],
  ["unclear", "asChild correlated ternary", page('<Badge asChild={on ? true : false} onClick={on ? go : undefined}>{on ? <button>x</button> : "x"}</Badge>')],
  ["unclear", "context content", page('<RadioGroup><Opts /></RadioGroup>','const Ctx = createContext(null)\nconst Opts = () => useContext(Ctx)')],
  ["unclear", "map over data with JSX", page('{groups.map((g) => <RadioGroup key={g.id}>{g.options}</RadioGroup>)}',`const groups = [{ id: 1, options: ${I} }]`)],
  ["clean", "children fn", page(`<Panel>{(x) => ${T}}</Panel>`,'const Panel = ({ children }) => <Card>{children(1)}</Card>')],
  ["clean", "switch helper", page('<Card>{body("a")}</Card>','function body(k) { switch (k) { case "a": return <CardContent>x</CardContent>; default: return <CardFooter /> } }')],
  ["clean", "cloneElement children", page(`<Panel>${T}</Panel>`,'const Panel = ({ children }) => <Card>{Children.map(children, (c) => cloneElement(c, { dense: true }))}</Card>')],
  ["clean", "isValidElement guard", page(`<Panel>${T}</Panel>`,'const Panel = ({ children }) => { const el = isValidElement(children) ? children : null; return <Card>{el}</Card> }')],
  ["clean", "obj assigned member", fnp('export default function P() { const slots = {}; slots.title = <CardTitle>x</CardTitle>; return <Card>{slots.title}</Card> }')],
  ["clean", "loading early return page", fnp('export default function P({ l }) { if (l) return <Card><CardContent>…</CardContent></Card>; return <Card><CardTitle>y</CardTitle></Card> }')],
  ["clean", "type satisfies/import attributes", f({"d.json":"{}","a.tsx":`import d from "./d.json" with { type: "json" }\nimport { Card } from "${PKG}"\nexport default () => <Card>{d.x}</Card>`})],
  ["clean", "JSX ns generic comp", page('<List<string> items={[]} render={(x) => <p>{x}</p>} />','function List<T,>({ items, render }: P<T>) { return <Card>{items.map(render)}</Card> }')],
  ["clean", "CSF base render spread correct", st('export default { title: "x" }\nexport const Base = { args: { type: "text" }, render: (args) => <Input {...args} /> }\nexport const B = { ...Base, args: { type: "email" } }')],
  ["clean", "CSF render in shared base", st('const base = { render: (args) => <Input {...args} /> }\nexport default { title: "x" }\nexport const B = { ...base, args: { type: "email" } }')],
  ["clean", "CSF RadioGroup args children", st('export default { component: RadioGroup, args: { children: <RadioGroupItem value="a" /> } }\nexport const A = {}')],
  ["unclear", "CSF RadioGroup spread story children", st('const base = { args: { children: <RadioGroupItem value="a" /> } }\nexport default { component: RadioGroup }\nexport const A = { ...base }')],
  ["clean", "CSF story sibling: component + children args in item", st('export default { component: Card }\nexport const A = { args: { children: <CardTitle>x</CardTitle> } }')],
  ["clean", "toggle type", fnp('export default function P() { const [s] = useState(false); const type = s ? "text" : "password"; return <Input type={type} /> }')],
  ["clean", "typeof children === string", page(`<Panel>${T}</Panel>`,'const Panel = ({ children }) => typeof children === "string" ? <p>{children}</p> : <Card>{children}</Card>')],
  ["unclear", "setState in effect", fnp('export default function P() { const [t, setT] = useState(null); useEffect(() => { setT(<CardTitle>x</CardTitle>) }, []); return <Card>{t}</Card> }')],
  ["clean", "parts via hook array", page('<RadioGroup><O /></RadioGroup>','function useO() { return ["a"].map((v) => <RadioGroupItem key={v} value={v} />) }\nfunction O() { const o = useO(); return <>{o}</> }')],
  ["unclear", "parts from useMemo destruct", page('<RadioGroup>{x}</RadioGroup>',`const { x } = { x: ${I} }`)],
  ["clean", "provider wrap", page(`<Prov>${T}</Prov>`,'const Ctx = createContext(null)\nfunction Prov({ children }) { const v = useMemo(() => ({ a: 1 }), []); return <Ctx.Provider value={v}><Card>{children}</Card></Ctx.Provider> }')],
  ["clean", "imported element const", f({"t.tsx":`import { CardTitle } from "${PKG}"\nexport const title = <CardTitle>x</CardTitle>`,"a.tsx":`import { Card } from "${PKG}"\nimport { title } from "./t"\nexport default () => <Card>{title}</Card>`})],
  ["caught", "alias of props in slot", page(`<Panel>${T}</Panel>`,'const Panel = (props) => { const p = props; return <><Card>{props.children}</Card><div>{p.children}</div></> }')],
  ["caught", "map elements mutated", page('{sizes.map((n) => <Grid key={n} cols={n} />)}','const sizes = [1, 2]\nsizes.push(13)')],
  ["caught", "const cond object mutated value", page('<Grid cols={cols} />','const cols = { base: 1 }\ncols.lg = 16')],
  ["caught", "map 2-step filter", page('{[2, 13].filter(Boolean).map((n) => <Grid key={n} cols={n} />)}')],
  ["caught", "part only in unused var", page('<RadioGroup><Opts /></RadioGroup>','function Opts() { const unused = <RadioGroup><RadioGroupItem value="a" /></RadioGroup>; return <p>none</p> }')],
  ["caught", "part under portal/handler named fn", page('<RadioGroup><Opts /></RadioGroup>','function Opts() { const open = () => show(<RadioGroup><RadioGroupItem value="a" /></RadioGroup>); return <button onClick={open}>x</button> }')],
  ["caught", "handler param reuse in arrow comp memo default", page('<Box />','const Box = memo(({ type = "radio" }) => <Input type={type} />)')],
  ["caught", "arrow param reassign ??=", page('<Box />','function Box({ type }) { type ??= "radio"; return <Input type={type} /> }')],
  ["caught", "export star two hops prop wrapper", f({"w.tsx":`import { Input } from "${PKG}"\nexport const Field = ({ kind, ...p }) => <Input type={kind} {...p} />`,"i.ts":`export * from "./w"`,"a.tsx":`import { Field as F } from "./i"\nexport default () => <F kind="radio" />`})],
  ["caught", "B spreads A.render, wrapper meta comp", st('const meta = { title: "x", component: Input, render: (args) => <Input {...args} /> }\nexport default meta\nconst Base = { args: {type:"radio"} }\nexport const A = { ...Base }')],
  ["caught", "story children missing via render spread", st('export default { title: "x" }\nexport const A = { args: { children: <RadioGroupItem value="a" /> }, render: (args) => <RadioGroup {...args} /> }\nexport const B = { ...A, args: { children: <p>none</p> } }')],
  ["caught", "story spread decorators? render reuse A.render", st('export default { title: "x" }\nexport const A = { args: { type: "text" }, render: (args) => <Input {...args} /> }\nexport const B = { render: A.render, args: { type: "radio" } }')],
  ["caught", "setState children wrapper in Card page", fnp('function Inner() { useEffect(() => { toast(<CardTitle>x</CardTitle>) }, []); return <p /> }\nexport default () => <Card><Inner /></Card>')],
  ["caught", "push escaped", fnp('function Inner({ out }) { out.push(<CardTitle>x</CardTitle>); return null }\nexport default () => <Card><Inner out={list} /></Card>')],
  ["unclear", "unused wrapper exported var", f({"t.tsx":`import { CardTitle } from "${PKG}"\nexport const title = <CardTitle>x</CardTitle>`})],
  ["clean", "arrow comp in if-return w/ hooks", page(`<Panel open>${T}</Panel>`,'const Panel = ({ open, children }) => open ? <Card>{children}</Card> : null')],
  ["clean", "Boolean(children)", page(`<Panel>${T}</Panel>`,'const Panel = ({ children }) => { const has = Boolean(children); return <Card data-has={has}>{children}</Card> }')],
  ["clean", "rest spread to outer + children in rest overridden", page(`<Panel id="a">${T}</Panel>`,'const Panel = ({ title, ...rest }) => <Card {...rest}><b>{title}</b>{rest.children}</Card>')],
  ["clean", "rest.children read", page(`<Panel id="a">${T}</Panel>`,'const Panel = ({ title, ...rest }) => <Card><b>{title}</b>{rest.children}</Card>')],
  ["clean", "cond guard on slot in Card sibling", page(`<Panel action={<CardAction>x</CardAction>} />`,'const Panel = ({ action }) => <Card>{action && <CardHeader>{action}</CardHeader>}</Card>')],
  ["caught", "destructuring assignment", page('<Box />','function Box({ type }) { [type] = ["radio"]; return <Input type={type} /> }')],
  ["caught", "mutated by function", page('<Tile />','const add=(o)=>{o.onClick=go}\nfunction Tile() { const a = {}; add(a); return <Card {...a}>x</Card> }')],
  ["caught", "let alias tag", page('<X>x</X>','let X = CardTitle')],
  ["caught", "cond component", page('<X onClick={go}>x</X>','const X = on ? Card : "div"')],
  ["caught", "array of comps", page('{[Card].map((C) => <C onClick={go} />)}')],
  ["caught", "children cloned with onClick", page('<Click><Card>x</Card></Click>','const Click = ({ children }) => cloneElement(children, { onClick: go })')],
  ["caught", "spread call", page('<Card {...getProps()}>x</Card>')],
  ["caught", "reduce", page('<Card {...Object.fromEntries(x)}>x</Card>')],
  ["caught", "switch let", page('<Box k="a"/>','function Box({k}) { let el; switch(k){ case "a": el = <CardTitle>x</CardTitle>; break; default: el = null } return <div>{el}</div> }')],
  ["caught", "ref forward onClick key string", page('<Card {...{ "onClick": go }}>x</Card>')],
  ["caught", "iife", page('<div>{(() => <CardTitle>x</CardTitle>)()}</div>')],
  ["caught", "async server comp", fnp('async function A(){ return <CardTitle>x</CardTitle> }\nexport default async function P(){ return <main><A/></main> }')],
  ["caught", "default export part in page", fnp('export default () => <CardTitle>x</CardTitle>')],
  ["caught", "suspense fallback", page('<Suspense fallback={<CardTitle>x</CardTitle>}><p/></Suspense>')],
  ["caught", "suspense fallback in card via title prop", page('<Card title={<CardTitle>x</CardTitle>} />')],
  ["clean", "context provider children", page('<P><CardTitle>x</CardTitle></P>','const Ctx = createContext(null)\nconst P = ({children}) => <Card><Ctx.Provider value={1}>{children}</Ctx.Provider></Card>')],
  ["clean", "asChild comp", page('<Card><Box><CardTitle>x</CardTitle></Box></Card>','const Box = ({asChild, children}) => { const C = asChild ? Slot : "div"; return <C>{children}</C> }')],
  ["clean", "motion wrapper", page('<Card><motion.div><CardTitle>x</CardTitle></motion.div></Card>')],
  ["clean", "table rows component", page('<TableScrollRegion label="t"><Table><TableHeader><Row head/></TableHeader><TableBody>{rows.map((r)=><Row key={r} r={r}/>)}</TableBody></Table></TableScrollRegion>','function Row({r}){ return <TableRow><TableCell>{r}</TableCell></TableRow> }')],
  ["clean", "rows chosen or empty", page('<TableScrollRegion label="t"><Table><TableHeader><TableRow><TableHead>a</TableHead></TableRow></TableHeader><TableBody>{rows.length === 0 ? <TableEmpty colSpan={1}>none</TableEmpty> : rows.map((r)=><TableRow key={r}><TableCell>{r}</TableCell></TableRow>)}</TableBody></Table></TableScrollRegion>')],
  ["clean", "select mapped groups", page('<Select value={v} onValueChange={set}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{Object.entries(g).map(([k,xs])=><SelectGroup key={k}><SelectLabel>{k}</SelectLabel>{xs.map((x)=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectGroup>)}</SelectContent></Select>')],
  ["unclear", "input type const obj", page('<Input type={T.email} />','const T = { email: "email" }')],
  ["clean", "input toggle via variable", page('<Input type={t} />','const t = show ? "text" : "password"')],
  ["clean", "field render", page('<Field label="a"><Input type="email" /></Field>')],
  ["clean", "input props typed wrapper unused type", page('<F label="a" />','function F({label, ...props}) { return <Field label={label}><Input {...props} /></Field> }')],
  ["clean", "helper returning tuple of jsx", page('<Card>{render("a")}</Card>','function render(k){ if (k==="a") return <CardTitle>a</CardTitle>; return null }')],
  ["clean", "reactnode var in object literal in jsx", page('<Card>{{ a: <CardTitle>a</CardTitle>, b: null }[k]}</Card>')],
  ["unclear", "tabs switch lookup", page('<Card>{views[k]}</Card>','const views = { a: <CardTitle>a</CardTitle> }')],
  ["clean", "useCallback render", page('<Card>{r()}</Card>','const r = useCallback(() => <CardTitle>a</CardTitle>, [])')],
  ["clean", "error boundary class", page('<Card><EB><CardTitle>a</CardTitle></EB></Card>','class EB extends React.Component { render(){ return this.props.children } }')],
  ["clean", "test file render", f({"a.test.tsx":imp+'it("x", () => { render(<Card><CardTitle>a</CardTitle></Card>) })'})],
  ["caught", "test file render", f({"a.test.tsx":imp+'it("x", () => { render(<CardTitle>a</CardTitle>) })'})],
  ["caught", "root render", f({"m.tsx":imp+'createRoot(el).render(<CardTitle>a</CardTitle>)'})],
  ["clean", "root render", f({"m.tsx":imp+'createRoot(el).render(<StrictMode><Card><CardTitle>a</CardTitle></Card></StrictMode>)'})],
  ["clean", "next layout children", f({"app/layout.tsx":imp+'export default function L({children}) { return <html><body><Card>{children}</Card></body></html> }'})],
  ["caught", "next page+layout parts", f({"app/layout.tsx":imp+'export default function L({children}) { return <RadioGroup>{children}</RadioGroup> }'})],
  ["clean", "generator of stories args fn children", st('export default { component: Button, args: { children: "Go" } }\nexport const A = { args: { size: "sm" } }')],
  ["caught", "story play JSX", st('export default { component: Card }\nexport const A = { args: { onClick: fn() } }')],
  ["caught", "object.assign spread", page('<Card {...Object.assign({}, { onClick: go })}>x</Card>')],
  ["caught", "grid cols template", page('<Grid cols={+"16"} />')],
  ["caught", "grid let", page('<Grid cols={c} />','let c = 16')],
  ["caught", "destructured default from object", page('<Input type={type} />','const { type = "radio" } = {}')],
  ["caught", "enum", page('<Input type={E.R} />','enum E { R = "radio" }')],
  ["caught", "export let mutated comp", page('<Panel><CardTitle>x</CardTitle></Panel>','let Panel = ({children}) => <Card>{children}</Card>; Panel = ({children}) => <div>{children}</div>')],
  ["caught", "function param shadow slot", page('<Panel><CardTitle>x</CardTitle></Panel>','const Panel = ({children}) => { const f = (children) => <Card>{children}</Card>; return <>{f("a")}<div>{children}</div></> }')],
  ["caught", "never returned slot", page('<Panel><CardTitle>x</CardTitle></Panel>','const Panel = ({children}) => { const a = <Card>{children}</Card>; return <div>{children}</div> }')],
]

describe("code that hides what it does", () => {
  it.each(CASES)("%s: %s", (kind, _, check) => {
    const { findings } = check()
    const said = findings.map(formatFinding).join("\n")
    if (kind === "caught") expect(said).toMatch(/ {2}(violation|unproven|unresolved)\n/)
    if (kind === "clean") expect(said).toBe("")
    if (kind === "unclear") expect(said).toMatch(/^(?![^]* {2}violation\n)[^]* {2}unproven\n/)
  })

  // Each wrapper uses the last one twice, so without remembering answers the work
  // doubles per level: 24 levels took minutes.
  it("wrappers around wrappers don't double the work each time", () => {
    const chain = (first, next) => [first, ...Array.from({ length: 24 }, (_, i) => next(`C${i + 1}`, `C${i}`))].join("\n")
    const started = Date.now()
    const inside = page("<C24 />", chain(`const C0 = () => ${T}`, (c, p) => `const ${c} = () => <div><${p} /><${p} /></div>`))()
    const props = page('<C24 type="radio" />', chain("const C0 = (p) => <Input {...p} />", (c, p) => `const ${c} = (p) => <div><${p} {...p} /><${p} {...p} /></div>`))()
    const parts = page(`<C24>${I}</C24>`, chain("const C0 = ({ children }) => <RadioGroup>{children}</RadioGroup>", (c, p) => `const ${c} = ({ children }) => <div><${p}>{children}</${p}><${p}>{children}</${p}></div>`))()
    expect(inside.findings.map((x) => x.status)).toEqual(["violation"])
    expect(props.findings.map((x) => x.status)).toEqual(["violation"])
    expect(parts.findings).toEqual([])
    expect(Date.now() - started).toBeLessThan(2000)
  })
})
