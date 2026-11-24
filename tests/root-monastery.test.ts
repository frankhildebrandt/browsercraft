import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { recipes } from '../src/game/crafting'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import monastery from '../src/world/prefabs/island/definitions/forest/woodland-ruin/wurzelkloster'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { rootMonasteryPlan } from '../src/world/prefabs/island/parts/root-monastery/plan'

function monasteries() {
  return Array.from({ length: 42 }, (_, i) => new IslandPrefab(monastery, [49, 56, -62], seedHash(`Wurzelkloster ${i}`),
    prefabPalette(i % 2 ? 'wurzelwildnis' : 'nebelwald', monastery, i), () => 55, undefined, i % 4))
}

test('the root monastery varies the wings around a real central cloister and glazed chapel', () => {
  const sites = monasteries()
  expect(new Set(sites.map(site => site.configuration.get('Grundriss'))).size).toBe(3)
  expect(new Set(sites.map(site => site.configuration.get('Räume')))).toEqual(new Set([3, 4, 5]))
  expect(new Set(sites.map(site => site.configuration.get('Hofbreite'))).size).toBeGreaterThan(1)
  expect(new Set(sites.map(site => site.configuration.get('Erhaltungszustand'))).size).toBe(3)
  for (const site of sites) {
    const cells = [...site.overview()]
    const glass = cells.filter(([, id]) => id >= Block.RootAmberGlass && id <= Block.RootVioletGlass + 1)
    expect(glass.length).toBeGreaterThan(5)
    expect(new Set(glass.map(([, id]) => id)).size).toBeGreaterThan(2)
    expect(glass.every(([, id]) => !blocks[id].occludes && architectureStates.get(id)?.block.design.kind === 'window')).toBe(true)
    expect(cells.some(([, id]) => id === Block.Bench)).toBe(true)
    expect(cells.some(([, id]) => id === Block.Bookcase)).toBe(true)
    expect(cells.some(([, id]) => id === Block.ClayPlanter)).toBe(true)
    expect(site.chests.every(chest => chest.loot.length > 1)).toBe(true)
    expect(site.chests.length).toBeGreaterThan(0)
  }
})

test('the three leaded glass colors can be crafted and keep their light openings when turned', () => {
  for (const base of [Block.RootAmberGlass, Block.RootGreenGlass, Block.RootVioletGlass]) {
    expect(recipes.some(recipe => recipe.result.id === base && recipe.station === 'bench')).toBe(true)
    for (const id of [base, base + 1]) {
      const { block, direction } = architectureStates.get(id)!
      expect(blocks[id].drop).toBe(base)
      expect(block.design.glass?.frame[direction]).toHaveLength(4)
    }
  }
})

test('a player enters the cloister from the forest trail across all layouts', () => {
  for (const site of monasteries()) {
    const [{ at: [x, y, z] }] = site.accessPoints
    const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: -site.rotation * Math.PI / 2, pitch: 0 },
      (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 55 ? Block.Stone : Block.Air))
    const [tx, , tz] = site.world(0, 0, 2)
    const arrived = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) < .3
    for (let i = 0; i < 280 && !arrived(); i++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(arrived()).toBe(true)
  }
})

test('the cloister walk connects every seeded room through a clear door', () => {
  for (const site of monasteries()) for (const room of rootMonasteryPlan(site).rooms) {
    site.place(frame => {
      const [x, y, z] = frame.world(0, 1, room.depth + 1)
      const [tx, , tz] = frame.world(0, 1, room.depth - 1)
      expect(site.writtenBlock([x, y, z]), room.use).toBe(Block.Air)
      const player = new PlayerController({ position: [x + .5, y, z + .5], yaw: -frame.rotation * Math.PI / 2, pitch: 0 },
        (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 55 ? Block.Stone : Block.Air))
      const arrived = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) < .32
      for (let i = 0; i < 130 && !arrived(); i++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      expect(arrived(), room.use).toBe(true)
    }, room.at, undefined, room.turn)
  }
})
