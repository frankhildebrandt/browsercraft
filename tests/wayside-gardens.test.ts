import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { foodForBiome } from '../src/world/foods'
import { seedHash } from '../src/world/noise'
import herbs from '../src/world/prefabs/island/definitions/field/garden/kraeuterterrasse'
import wayside from '../src/world/prefabs/island/definitions/field/garden/wanderergaertchen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

const climates = ['temperate', 'mediterran', 'winterlande', 'steppe'] as const

function samples(design: typeof wayside) {
  return Array.from({ length: 36 }, (_, i) => {
    const biome = climates[i % climates.length]
    const site = new IslandPrefab(design, [-14, 70, 24], seedHash(`Weggarten ${i}`),
      prefabPalette(biome, design, i), () => 69, undefined, (i + Math.floor(i / climates.length)) % 4)
    return { site, food: foodForBiome.get(biome)! }
  })
}

function harvestable(p: IslandPrefab, plant: number) {
  return [...p.overview()].filter(([at, id]) => id === plant &&
    p.writtenBlock([at[0], at[1] - 1, at[2]]) === Block.TilledEarth).length
}

function walkTo(p: IslandPrefab, local: [number, number, number]) {
  expect(p.accessPoints.length).toBeGreaterThan(0)
  const { at: [x, y, z] } = p.accessPoints[0]
  const [endX, endY, endZ] = p.world(...local)
  const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: -p.rotation * Math.PI / 2, pitch: 0 },
    (x, y, z) => p.writtenBlock([x, y, z]) ?? (y < p.y ? Block.Stone : Block.Air))
  const arrived = () => Math.hypot(endX + .5 - player.pose.position[0], endZ + .5 - player.pose.position[2]) < .24
  for (let i = 0; i < 240 && !arrived(); i++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(arrived()).toBe(true)
  expect(player.pose.position[1]).toBeCloseTo(endY, 1)
}

test('wayside gardens vary their bed arrangement and supply visitors with local harvest and tools', () => {
  const variants = samples(wayside)
  expect(new Set(variants.map(({ site }) => site.configuration.get('Beetplan'))).size).toBe(3)
  expect(new Set(variants.map(({ site }) => site.configuration.get('Pflegezustand'))).size).toBe(2)
  for (const { site, food } of variants) {
    const plan = site.configuration.get('Beetplan')
    expect(site.writtenBlock(site.world(-2, 0, 0)) === Block.TilledEarth).toBe(plan !== 'Querbeete')
    expect(site.writtenBlock(site.world(2, 0, 0)) === Block.TilledEarth).toBe(plan === 'Längsbeete')
    expect(harvestable(site, food.block)).toBeGreaterThan(3)
    expect(site.chests).toHaveLength(1)
    expect(site.chests[0].loot).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: food.item }), expect.objectContaining({ id: Item.Hoe }),
    ]))
    walkTo(site, [0, 1, 0])
  }
})

test('herb terraces vary their stair position and allow walking to the upper harvest', () => {
  const variants = samples(herbs)
  expect(new Set(variants.map(({ site }) => site.configuration.get('Ebenen')))).toEqual(new Set([2, 3]))
  expect(new Set(variants.map(({ site }) => site.configuration.get('Aufgang'))).size).toBe(3)
  for (const { site, food } of variants) {
    const levels = Number(site.configuration.get('Ebenen'))
    const width = (Number(site.configuration.get('Breite')) - 1) / 2
    const approach = site.configuration.get('Aufgang')
    const x = approach === 'Links' ? 1 - width : approach === 'Rechts' ? width - 2 : 0
    expect(harvestable(site, food.block)).toBeGreaterThan(3)
    expect(site.chests[0]?.loot.some(entry => entry.id === food.item)).toBe(true)
    walkTo(site, [x, levels, 4 - 2 * levels])
  }
})
