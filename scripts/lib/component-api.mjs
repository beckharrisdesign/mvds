// What src/index.ts exports, as TypeScript sees it: each component, the file it
// comes from and the props it takes. Usage rules are held to this, so a rule
// can't outlive the prop it names.
//
// Asking the type checker is the point. A text search for `cols` would find the
// HTML attribute of the same name after Grid's own prop had been renamed.
import { join, relative, sep } from "node:path"
import ts from "typescript"

/** @returns {Record<string, { file: string, props: Set<string> }>} */
export function componentApi(root, entry = "src/index.ts") {
  const config = ts.getParsedCommandLineOfConfigFile(join(root, "tsconfig.app.json"), {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (d) => {
      throw new Error(ts.flattenDiagnosticMessageText(d.messageText, "\n"))
    },
  })
  const program = ts.createProgram([join(root, entry)], config.options)
  const checker = program.getTypeChecker()
  const source = program.getSourceFile(join(root, entry))
  const out = {}
  for (let symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(source))) {
    const name = symbol.name
    if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    if (!/^[A-Z]/.test(name) || !(symbol.flags & ts.SymbolFlags.Value)) continue
    const type = checker.getTypeOfSymbolAtLocation(symbol, source)
    const [signature] = type.getCallSignatures()
    if (!signature) continue
    const param = signature.getParameters()[0]
    const props = param ? checker.getPropertiesOfType(checker.getTypeOfSymbolAtLocation(param, source)) : []
    const file = relative(root, symbol.declarations[0].getSourceFile().fileName).split(sep).join("/")
    out[name] = { file, props: new Set(props.map((p) => p.name)) }
  }
  return out
}
