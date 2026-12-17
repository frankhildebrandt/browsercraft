import { realpathSync } from 'node:fs'
import { basename, dirname, relative, sep } from 'node:path'
import ts from 'typescript'
import { inspectRuntimeGraph } from './core-check/runtime-graph.ts'

const configPath = realpathSync(process.argv[2] ?? 'tsconfig.core.json')
const config = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic: report,
})

if (!config || config.errors.length) {
  for (const error of config?.errors ?? []) report(error)
  process.exitCode = 1
} else {
  const { files, violations, frameworkSource } = inspectRuntimeGraph(configPath, config)
  for (const violation of violations) process.stderr.write(`${violation}\n`)
  if (violations.length) {
    process.exitCode = 1
  } else {
    const program = ts.createProgram([...config.fileNames, ...files], config.options)
    checkTypes(program, config.fileNames, frameworkSource)
  }
}

function checkTypes(program: ts.Program, entries: string[], frameworkSource: (file: string) => boolean) {
  const library = dirname(realpathSync(ts.getDefaultLibFilePath(program.getCompilerOptions())))
  const declarations = new Set(entries
    .filter(file => /\.d\.[cm]?ts$/.test(file) && ts.sys.fileExists(file))
    .map(file => realpathSync(file)))
  const unexpected = program.getSourceFiles().find(source => {
    const file = realpathSync(source.fileName)
    if (dirname(file) === library) return !/^lib\.(?:es\d+|esnext|decorators)(?:\.[a-z0-9]+)*\.d\.ts$/.test(basename(file))
    if (frameworkSource(file)) return false
    const [directory, ...segments] = relative(dirname(configPath), file).split(sep)
    return !declarations.has(file) && (directory !== 'src' || segments.includes('node_modules'))
  })
  if (unexpected) {
    process.stderr.write(`Core type environment includes ${basename(unexpected.fileName)} from ${unexpected.fileName}\n`)
    process.exitCode = 1
    return
  }

  const diagnostics = ts.getPreEmitDiagnostics(program)
  for (const diagnostic of diagnostics) report(diagnostic)
  if (diagnostics.length) process.exitCode = 1
}

function report(diagnostic: ts.Diagnostic) {
  process.stderr.write(ts.formatDiagnostic(diagnostic, {
    getCanonicalFileName: fileName => fileName,
    getCurrentDirectory: ts.sys.getCurrentDirectory,
    getNewLine: () => ts.sys.newLine,
  }))
}
