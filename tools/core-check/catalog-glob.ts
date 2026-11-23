import ts from 'typescript'

const relativeTypeScriptGlob = /^!?\.\/(?:(?:[\w-]+|\*\*)\/)*(?:[\w-]+|\*)\.ts$/

export function isCatalogGlob(node: ts.Node): node is ts.CallExpression {
  if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return false
  const { expression, name } = node.expression
  return name.text === 'glob' && ts.isMetaProperty(expression) && expression.keywordToken === ts.SyntaxKind.ImportKeyword
}

/** Expand the relative TypeScript patterns used by the block catalogs. */
export function expandCatalogGlob(call: ts.CallExpression, directory: string) {
  const pattern = call.arguments[0]
  if (!pattern) return undefined
  const includes: string[] = []
  const excludes: string[] = []
  for (const entry of ts.isArrayLiteralExpression(pattern) ? pattern.elements : [pattern]) {
    if (!ts.isStringLiteralLike(entry) || !relativeTypeScriptGlob.test(entry.text)) return undefined
    if (entry.text.startsWith('!')) excludes.push(entry.text.slice(1))
    else includes.push(entry.text)
  }
  if (!includes.length) return undefined
  return ts.sys.readDirectory(directory, ['.ts'], excludes, includes)
}
