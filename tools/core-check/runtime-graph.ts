import { realpathSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import ts from 'typescript'
import { expandCatalogGlob, isCatalogGlob } from './catalog-glob.ts'

const sourceExtension = /\.(?:[cm]?ts|tsx)$/
const declarationExtension = /\.d\.[cm]?ts$/
const adapter = /^(?:src\/(?:ui|render|save|multiplayer)\/|src\/(?:main|world\/chunk-manager)\.ts$)|\.worker\.[cm]?ts$/

export function inspectRuntimeGraph(configPath: string, config: ts.ParsedCommandLine) {
  const root = dirname(configPath)
  const sourceRoot = join(realpathSync(join(root, 'node_modules')), 'slop3.js', 'src') + sep
  const frameworkSource = (file: string) => file.startsWith(sourceRoot) && sourceExtension.test(file)
    && !declarationExtension.test(file) && !file.slice(sourceRoot.length).split(sep).includes('node_modules')
  const relativeName = (file: string) => relative(root, file).split(sep).join('/')
  const resolutionCache = ts.createModuleResolutionCache(root, name => name, config.options)
  const files = new Set<string>()
  const violations: string[] = []

  function visit(file: string, parents: readonly string[], edge?: string) {
    const realFile = realpathSync(file)
    const name = relativeName(realFile)
    const trail = [...parents, name]
    if (!frameworkSource(realFile) && (!name.startsWith('src/') || /(?:^|\/)node_modules\//.test(name) || adapter.test(name)
      || !sourceExtension.test(name) || declarationExtension.test(name))) {
      violations.push(`${edge ? `${edge}: ` : ''}runtime dependency crosses the core boundary: ${trail.join(' -> ')}`)
      return
    }
    if (files.has(realFile)) return
    files.add(realFile)

    const source = ts.createSourceFile(realFile, ts.sys.readFile(realFile)!, config.options.target ?? ts.ScriptTarget.Latest, true)
    function location(node: ts.Node) {
      const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source))
      return `${name}:${line + 1}:${character + 1}`
    }

    function scan(node: ts.Node) {
      const specifier = runtimeSpecifier(node)
      if (specifier) followImport(specifier)
      if (isCatalogGlob(node)) followGlob(node)
      ts.forEachChild(node, scan)
    }

    function followImport(specifier: ts.Node) {
      const edge = location(specifier)
      if (!ts.isStringLiteralLike(specifier)) {
        violations.push(`${edge}: runtime dependency must use a string literal (${trail.join(' -> ')})`)
        return
      }
      const mode = ts.getModeForUsageLocation(source, specifier, config.options)
      const { resolvedModule } = ts.resolveModuleName(specifier.text, realFile, config.options, ts.sys, resolutionCache, undefined, mode)
      const file = resolvedModule && realpathSync(resolvedModule.resolvedFileName)
      const portable = file && frameworkSource(file) && (specifier.text.startsWith('slop3.js/')
        || (frameworkSource(realFile) && specifier.text.startsWith('.')))
      if (file && (portable || (!resolvedModule.isExternalLibraryImport && !frameworkSource(file)))) visit(file, trail, edge)
      else violations.push(`${edge}: runtime dependency "${specifier.text}" is external or unresolved (${trail.join(' -> ')})`)
    }

    function followGlob(call: ts.CallExpression) {
      const edge = location(call)
      const matches = expandCatalogGlob(call, dirname(realFile))
      if (matches) for (const match of matches) visit(match, trail, edge)
      else violations.push(`${edge}: unsupported import.meta.glob pattern in the core (${trail.join(' -> ')})`)
    }

    scan(source)
  }

  for (const file of config.fileNames) {
    if (!declarationExtension.test(file) && ts.sys.fileExists(file)) visit(file, [])
  }
  return { files, violations, frameworkSource }
}

/** Only a whole type-only declaration is guaranteed to disappear with verbatim module syntax. */
function runtimeSpecifier(node: ts.Node) {
  if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) return node.moduleSpecifier
  if (ts.isExportDeclaration(node) && !node.isTypeOnly) return node.moduleSpecifier
  if (ts.isImportEqualsDeclaration(node) && !node.isTypeOnly && ts.isExternalModuleReference(node.moduleReference)) {
    return node.moduleReference.expression
  }
  if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword
    || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) return node.arguments[0]
}
