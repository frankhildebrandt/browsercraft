import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import camp from '../src/world/prefabs/island/definitions/field/landmarks/zeltlager'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function campSites() {
  return Array.from({ length: 36 }, (_, index) => new IslandPrefab(camp, [31, 80, -17], seedHash(`Zeltlager ${index}`),
    prefabPalette(index % 2 ? 'steppe' : 'temperate', camp, index), () => 79, undefined, index % 4))
}

function reachCookingCourt(site: IslandPrefab) {
  const access = site.accessPoints[0]
  expect(access).toBeDefined()
  const [x, y, z] = access.at
  const [ex, ey, ez] = site.world(0, 1, 3)
  const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: -site.rotation * Math.PI / 2, pitch: 0 },
    (x, y, z) => site.writtenBlock([x, y, z]) ?? (y < site.y ? Block.Stone : Block.Air))
  const arrived = () => Math.hypot(player.pose.position[0] - ex - .5, player.pose.position[2] - ez - .5) < .25
  for (let t = 0; t < 240 && !arrived(); t++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(arrived()).toBe(true)
  expect(player.pose.position[1]).toBeCloseTo(ey, 1)
}

test('the walking trail camp varies the number and arrangement of grounded sleeping tents', () => {
  const sites = campSites()
  expect(new Set(sites.map(site => site.configuration.get('Zelte')))).toEqual(new Set([2, 3, 4]))
  expect(new Set(sites.map(site => site.configuration.get('Lagerform'))).size).toBe(3)
  expect(new Set(sites.map(site => site.configuration.get('Zustand'))).size).toBe(2)
  for (const site of sites) {
    const wall = site.writtenBlock(site.world(-3, 1, -1))
    expect(wall === site.palette.stone).toBe(site.configuration.get('Lagerform') === 'Im Windschatten')
    const sleepingSpots = [...site.overview()].filter(([, id]) => id === Block.BlueCarpet).map(([at]) => at)
    expect(sleepingSpots).toHaveLength(site.configuration.get('Zelte') as number)
    for (const [x, y, z] of sleepingSpots) {
      expect(Math.hypot(x - site.x, z - site.z)).toBeGreaterThan(4)
      expect(site.writtenBlock([x, y - 1, z])).toBe(site.palette.wood)
      expect(site.writtenBlock([x, y - 2, z])).toBe(site.palette.beam)
    }
  }
})

test('the campfire and the stocked supply chest sit on a walkable common court', () => {
  for (const site of campSites()) {
    expect(site.writtenBlock(site.world(0, 1, 0))).toBe(Block.Campfire)
    expect(site.writtenBlock(site.world(3, 0, 3))).toBe(site.palette.stone)
    expect(site.writtenBlock(site.world(3, 1, 3))).toBe(Block.CeramicJug)
    expect(site.chests).toHaveLength(1)
    expect(site.chests[0].loot.some(({ id }) => id === Item.Firestarter)).toBe(true)
    reachCookingCourt(site)
  }
})

test('camp floors follow local ground below the placement survey height', () => {
  const site = new IslandPrefab(camp, [31, 80, -17], seedHash('Ebener Lagergrund'), prefabPalette('steppe', camp, 0),
    () => 76, undefined, 0)
  expect(site.writtenBlock(site.world(0, -2, 0))).toBe(Block.Campfire)
  expect(site.writtenBlock(site.world(0, -3, 7))).toBe(Block.RootLoam)
  expect(site.chests[0].at[1]).toBe(78)
  expect([...site.overview()].filter(([, id]) => id === Block.BlueCarpet).every(([at]) => at[1] === 78)).toBe(true)
})
