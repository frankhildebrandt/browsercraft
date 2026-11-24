import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import charcoal from '../src/world/prefabs/island/definitions/forest/woodland-hut/koehlerunterstand'
import woodshed from '../src/world/prefabs/island/definitions/forest/woodland-hut/waldschuppen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function samples(design: typeof woodshed) {
  return Array.from({ length: 32 }, (_, i) => new IslandPrefab(design, [-21, 77, 47], seedHash(`Waldarbeit ${i}`),
    prefabPalette(i % 2 ? 'temperate' : 'nadelwald', design, i), () => 76, undefined, i % 4))
}

test('woodsheds keep tools and firewood in different bays under a reachable roof', () => {
  const sites = samples(woodshed)
  expect(new Set(sites.map(p => p.configuration.get('Dachform'))).size).toBe(2)
  expect(new Set(sites.map(p => p.configuration.get('Aufbau'))).size).toBe(3)
  expect(new Set(sites.map(p => p.configuration.get('Holzvorrat')))).toEqual(new Set([2, 3, 4]))
  for (const p of sites) {
    const w = p.width - 1, l = p.length - 1
    const side = p.configuration.get('Holzseite') === 'West' ? -1 : 1
    const x = side * (w - 1)
    expect(p.writtenBlock(p.world(-x, 1, 0))).toBe(Block.Bench)
    expect(p.writtenBlock(p.world(x, 1, 1 - l))).toBe(p.palette.beam)
    expect(p.writtenBlock(p.world(0, 0, l + 1))).toBe(p.palette.wood)
    expect(p.chests).toHaveLength(1)

    const [sx, sy, sz] = p.world(0, 1, l + 1), [tx, ty, tz] = p.world(0, 1, 1 - l)
    const player = new PlayerController({ position: [sx + .5, sy, sz + .5], yaw: -p.rotation * Math.PI / 2, pitch: 0 },
      (x, y, z) => p.writtenBlock([x, y, z]) ?? (y < p.y ? Block.Stone : Block.Air))
    const arrived = () => Math.hypot(tx + .5 - player.pose.position[0], tz + .5 - player.pose.position[2]) < .3
    for (let tick = 0; tick < 180 && !arrived(); tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(arrived()).toBe(true)
    expect(player.pose.position[1]).toBeCloseTo(ty, 1)
  }
})

test('the charcoal site uses one or two ground-level meilers and stocks useful fuel', () => {
  const sites = samples(charcoal)
  expect(new Set(sites.map(p => p.configuration.get('Meiler')))).toEqual(new Set([1, 2]))
  expect(new Set(sites.map(p => p.configuration.get('Meilerzustand'))).size).toBe(3)
  for (const p of sites) {
    const side = p.configuration.get('Unterstandseite') === 'West' ? -1 : 1
    expect(p.writtenBlock(p.world(side * 3, 0, -1))).toBe(p.palette.wood)
    expect(p.writtenBlock(p.world(-side * 3, 0, -2))).toBe(Block.Cinder)
    expect(p.writtenBlock(p.world(-side * 3, 0, 3)) === Block.Cinder).toBe(p.configuration.get('Meiler') === 2)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.some(({ id }) => id === Block.Coal)).toBe(true)
  }
})
