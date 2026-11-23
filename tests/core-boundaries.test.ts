import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

const project = fileURLToPath(new URL('../', import.meta.url))
const catalog = `
  declare global { interface ImportMeta { glob(patterns: string[], options: object): object } }
  export const rules = import.meta.glob(['./catalog/**/*.ts', '!./catalog/**/catalog.ts'], { eager: true, import: 'default' })
`

function checkFixture(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'wuerfelwild-core-'))
  try {
    symlinkSync(join(project, 'node_modules'), join(root, 'node_modules'), 'junction')
    const config = join(root, 'tsconfig.json')
    writeFileSync(config, JSON.stringify({
      extends: join(project, 'tsconfig.core.json'),
      compilerOptions: { paths: { '@rules': ['./src/game/rules.ts'] } },
      files: ['src/game/island.ts'],
    }))
    for (const [name, contents] of Object.entries(files)) {
      const path = join(root, name)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, contents)
    }

    const { status, stdout, stderr, error } = spawnSync(process.execPath, [
      '--experimental-strip-types', join(project, 'tools/check-core.ts'), config,
    ], { cwd: root, encoding: 'utf8' })
    if (error) throw error
    return { status, output: stdout + stderr }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('the core can use neutral project types and runtime rules behind an alias', () => {
  const { status, output } = checkFixture({
    'src/game/island.ts': `
      import type { Cell } from '../save/record'
      import { height } from '@rules'
      export const cell: Cell = [0, height, 0]
    `,
    'src/game/rules.ts': `export { height } from './terrain'`,
    'src/game/terrain.ts': `export const height = 5`,
    'src/save/record.ts': `export type Cell = [number, number, number]`,
  })

  expect(status, output).toBe(0)
})

test('an alias and re-exports cannot hide a relative import of a storage adapter', () => {
  const { status, output } = checkFixture({
    'src/game/island.ts': `export { load } from '@rules'`,
    'src/game/rules.ts': `export { load } from './barrel'`,
    'src/game/barrel.ts': `export { load } from '../save/adapter'`,
    'src/save/adapter.ts': `export const load = () => []`,
  })

  expect(status, output).toBe(1)
  expect(output).toContain('src/game/island.ts -> src/game/rules.ts -> src/game/barrel.ts -> src/save/adapter.ts')
})

test('catalog globs and dynamic imports are part of the runtime graph', () => {
  const { status, output } = checkFixture({
    'src/game/island.ts': `export { rules } from '@rules'`,
    'src/game/rules.ts': catalog,
    'src/game/catalog/forest/rule.ts': `export default () => import('../../../render/presentation')`,
    'src/render/presentation.ts': `export const paint = () => []`,
  })

  expect(status, output).toBe(1)
  expect(output).toContain('src/game/island.ts -> src/game/rules.ts -> src/game/catalog/forest/rule.ts -> src/render/presentation.ts')
})

test('glob matches receive the same type check as directly imported files', () => {
  const { status, output } = checkFixture({
    'src/game/island.ts': `export { rules } from '@rules'`,
    'src/game/rules.ts': catalog,
    'src/game/catalog/forest/catalog.ts': `import '../../../render/presentation'`,
    'src/game/catalog/forest/rule.ts': `export default document.title`,
    'src/render/presentation.ts': `export const paint = () => []`,
  })

  expect(status, output).toBe(1)
  expect(output).toMatch(/src\/game\/catalog\/forest\/rule\.ts.*Cannot find name 'document'/)
})

test.each(['three', 'three/addons/math/OBB.js', 'ws', 'fake-indexeddb'])('the core rejects runtime imports of %s', specifier => {
  const { status, output } = checkFixture({ 'src/game/island.ts': `import '${specifier}'` })

  expect(status, output).toBe(1)
  expect(output).toContain(`runtime dependency "${specifier}"`)
})

test('DOM, IndexedDB and WebSocket globals are unavailable in the core', () => {
  const { status, output } = checkFixture({
    'src/game/island.ts': `export const browser = [document, indexedDB, new WebSocket('wss://example.invalid')]`,
  })

  expect(status, output).toBe(1)
  expect(output).toContain("Cannot find name 'document'")
  expect(output).toContain("Cannot find name 'indexedDB'")
  expect(output).toContain("Cannot find name 'WebSocket'")
})

test('a type-only dependency cannot reintroduce DOM globals', () => {
  const { status, output } = checkFixture({
    'src/game/island.ts': `import type { Cell } from './cell'; export const cell: Cell = document.title.length`,
    'src/game/cell.ts': `/// <reference lib="dom" />\nexport type Cell = number`,
  })

  expect(status, output).toBe(1)
  expect(output).toContain('type environment includes lib.dom.d.ts')
})
