import { expect, test } from 'vitest'
import { alpineRange, alpineRangeIds } from '../src/world/alpine-ranges'
import type { AlpineRange } from '../src/world/alpine-ranges'
import { Block } from '../src/world/block-ids'
import { HEIGHT } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { Terrain } from '../src/world/terrain'

const snow = new Set<number>([Block.Snow, Block.SnowyGranite, Block.Ice])

test('each alpine seed can choose a named reference or roll among all eight ranges', () => {
  expect(alpineRange('alpen:Säntis', 17)).toBe('saentis')
  expect(alpineRange('alpen:Mont Blanc Nord', 17)).toBe('montblanc')
  expect(alpineRange('alpen:Graubünden Hochtal', 17)).toBe('graubuenden')
  expect(alpineRange('alpen:Engadin', 17)).toBe('graubuenden')
  const rolled = new Set(Array.from({ length: 64 }, (_, index) => {
    const seed = `alpen:Ausflug ${index}`
    return alpineRange(seed, seedHash(seed))
  }))
  expect(rolled).toEqual(new Set(alpineRangeIds))
})

function sampleRange(id: AlpineRange) {
  const terrain = new Terrain(`alpen:${id}`, undefined, 768, 'oval')
  const materials = new Map<number, number>()
  let summit = 0
  for (let z = -330; z <= 330; z += 7) for (let x = -330; x <= 330; x += 7) {
    const [height, block] = terrain.sampleSurface(x, z)
    summit = Math.max(summit, height)
    if (height > 57) materials.set(block, (materials.get(block) ?? 0) + 1)
  }
  return { terrain, summit, materials, snow: [...snow].reduce((sum, id) => sum + (materials.get(id) ?? 0), 0) }
}

test('green pastures and limestone cliffs contrast with the glaciated massif', () => {
  const jura = sampleRange('jura'), meadow = sampleRange('seiseralm'), glacier = sampleRange('montblanc')
  expect(jura.snow).toBe(0)
  expect(meadow.snow).toBe(0)
  expect(meadow.materials.get(Block.AlpineTurf)).toBeGreaterThan(1000)
  expect(jura.materials.get(Block.Limestone)).toBeGreaterThan(25)
  expect(glacier.materials.get(Block.Ice)).toBeGreaterThan(50)
  expect(glacier.snow).toBeGreaterThan(500)
  expect(glacier.summit).toBeGreaterThan(jura.summit + 80)
})

test('Bündner valleys have larches, water, a dry landing and steep high ground', () => {
  const { terrain, summit, materials } = sampleRange('graubuenden')
  expect(terrain.alpineRange).toBe('graubuenden')
  expect(summit).toBeGreaterThan(225)
  expect(summit).toBeLessThan(HEIGHT - 63)
  expect(materials.get(Block.AlpineTurf)).toBeGreaterThan(500)
  expect(terrain.rivers.length + terrain.lakes.length).toBeGreaterThan(0)
  const logs = new Set<number>()
  terrain.visitTrees(-200, -200, 200, 200, tree => logs.add(tree.log!))
  expect(logs).toContain(Block.LarchLog)
  expect(logs).toContain(Block.Log)
  expect(terrain.surface(0, 0)).toBeGreaterThan(terrain.waterlineAt(0, 0))
})
