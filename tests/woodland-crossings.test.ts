import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import fernWalk from '../src/world/prefabs/island/definitions/forest/bridge/steg-ueber-die-farne'
import forestBridge from '../src/world/prefabs/island/definitions/forest/bridge/waldbrueckchen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function samples(design: typeof forestBridge) {
  return Array.from({ length: 32 }, (_, i) => new IslandPrefab(design, [19, 70, -22], seedHash(`Waldübergang ${i}`),
    prefabPalette(i % 2 ? 'temperate' : 'nadelwald', design, i), () => 69, undefined, i % 4))
}

function walkAcross(p: IslandPrefab) {
  const halfLength = (Number(p.configuration.get('Steglänge')) - 1) / 2
  const [x, y, z] = p.world(0, 0, halfLength + 2)
  const [ex, ey, ez] = p.world(0, 0, -halfLength - 3)
  const player = new PlayerController({ position: [x + .5, y, z + .5], yaw: -p.rotation * Math.PI / 2, pitch: 0 },
    (x, y, z) => p.writtenBlock([x, y, z]) ?? (y < p.y ? Block.Stone : Block.Air))
  const arrived = () => Math.hypot(ex + .5 - player.pose.position[0], ez + .5 - player.pose.position[2]) < .3
  for (let tick = 0; tick < 240 && !arrived(); tick++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(arrived()).toBe(true)
  expect(player.pose.position[1]).toBeCloseTo(ey, 1)
}

test('the forest bridge spans wet or dry streambeds at two widths with clear landings', () => {
  const sites = samples(forestBridge)
  expect(new Set(sites.map(p => p.configuration.get('Bachbett'))).size).toBe(3)
  expect(new Set(sites.map(p => p.configuration.get('Stegbreite')))).toEqual(new Set([3, 5]))
  expect(new Set(sites.map(p => p.configuration.get('Steglänge')))).toEqual(new Set([7, 9, 11]))
  for (const p of sites) {
    const wet = p.configuration.get('Bachbett') === 'Wasserlauf'
    expect(p.writtenBlock(p.world(0, -1, 0)) === Block.Water).toBe(wet)
    expect(p.writtenBlock(p.world(0, -2, 0))).toBeDefined()
    expect(p.accessPoints).toHaveLength(2)
    walkAcross(p)
  }
})

test('the fern boardwalk shifts its planks without losing the path over the wet pockets', () => {
  const sites = samples(fernWalk)
  expect(new Set(sites.map(p => p.configuration.get('Bohlenweg'))).size).toBe(3)
  expect(new Set(sites.map(p => p.configuration.get('Wasserstellen')))).toEqual(new Set([1, 2]))
  for (const p of sites) {
    const count = [-3, 3].filter(x => p.writtenBlock(p.world(x, -1, x < 0 ? -1 : 1)) === Block.Water).length
    expect(count).toBe(p.configuration.get('Wasserstellen'))
    expect(p.accessPoints).toHaveLength(2)
    walkAcross(p)
  }
})
