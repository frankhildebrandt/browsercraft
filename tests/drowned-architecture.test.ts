import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import walk from '../src/world/prefabs/island/definitions/reef/submerged-ruin/versunkener-wandelgang'
import berths from '../src/world/prefabs/island/definitions/underwater/drowned-berth'
import shrines from '../src/world/prefabs/island/definitions/underwater/sunken-sanctuary'
import baths from '../src/world/prefabs/island/definitions/underwater/sunken-sanctuary/versunkenes-badehaus'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function ruins(design: typeof walk) {
  return Array.from({ length: 40 }, (_, i) => new IslandPrefab(design, [-28, 20, 62], seedHash(`Versunken ${i}`),
    prefabPalette(i % 2 ? 'perlenlagune' : 'mediterran', design, i), () => 18, undefined, i % 4))
}

function swimmer(site: IslandPrefab, start: Vec3) {
  const read = (x: number, y: number, z: number) => site.writtenBlock([x, y, z]) ?? (y <= 18 ? Block.Stone : Block.Water)
  const at = ([x, y, z]: Vec3): Vec3 => [x + .5, y + .12, z + .5]
  const player = new PlayerController({ position: at(site.world(...start)), yaw: 0, pitch: 0 }, read)
  expect(bodyClear(player.pose.position, read)).toBe(true)
  return (...points: readonly Vec3[]) => {
    for (const point of points) {
      const [tx, , tz] = at(site.world(...point))
      const [x, , z] = player.pose.position
      player.pose.yaw = Math.atan2(x - tx, z - tz)
      const arrived = () => Math.hypot(player.pose.position[0] - tx, player.pose.position[2] - tz) < .25
      for (let step = 0; step < 280 && !arrived(); step++)
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      expect(arrived(), `cannot reach ${point} in ${site.design.name}`).toBe(true)
      expect(player.swimming).toBe(true)
      player.stopHorizontal()
    }
  }
}

test('the drowned baths have seeded recessed pools, a swim-through threshold and a stocked chamber behind a seal', () => {
  const sites = ruins(baths)
  expect(new Set(sites.map(site => site.configuration.get('Beckenform'))).size).toBe(3)
  expect(new Set(sites.map(site => site.configuration.get('Beckentiefe')))).toEqual(new Set([1, 2]))
  expect(new Set(sites.map(site => site.configuration.get('Badmosaik'))).size).toBe(3)
  for (const site of sites) {
    const l = site.length
    const cells = [...site.overview()]
    expect(cells.filter(([, id]) => id === Block.SluiceSeal)).toHaveLength(1)
    expect(site.chests).toHaveLength(1)
    expect(site.chests[0].loot.some(stack => stack.id === Block.CeramicJug)).toBe(true)
    expect(cells.filter(([[, y], id]) => y === site.y && id === Block.Water).length).toBeGreaterThanOrEqual(9)
    swimmer(site, [0, 1, l + 1])([0, 1, l - 1])
  }
})

test('the drowned walkway admits a swimmer through every layout and leaves room around its clam', () => {
  const sites = ruins(walk)
  expect(new Set(sites.map(site => site.configuration.get('Gangform'))).size).toBe(3)
  expect(new Set(sites.map(site => site.configuration.get('Gewölbe'))).size).toBe(3)
  for (const site of sites) {
    const l = site.length
    const bend = Number(site.configuration.get('Versatz'))
    const cells = [...site.overview()]
    expect(cells.filter(([, id]) => id === Block.PearlClam)).toHaveLength(1)
    expect(cells.some(([, id]) => id === Block.Lanternweed)).toBe(true)
    swimmer(site, [0, 1, l])([0, 1, 0], [bend, 1, 0], [bend, 1, -l])
  }
})

test('drowned harbors leave a two-block swimming lane alongside their cargo', () => {
  for (const design of berths) for (const site of ruins(design)) {
    expect(site.chests.length, design.name).toBeGreaterThan(0)
    for (let z = -4; z <= 4; z++) for (const y of [1, 2]) {
      expect(site.writtenBlock(site.world(0, y, z)), design.name).toBe(Block.Water)
    }
    const [x, y, z] = site.chests[0].at
    expect(site.writtenBlock([x, y - 1, z]), design.name).toBeDefined()
    expect(site.writtenBlock([x, y + 1, z]), design.name).toBe(Block.Water)
    swimmer(site, [0, 1, -4])([0, 1, 0], [0, 1, 4])
  }
})

test('temple courts have a flooded entrance and a recoverable offering', () => {
  for (const design of shrines) for (const site of ruins(design)) {
    expect(site.chests.length, design.name).toBeGreaterThan(0)
    for (const [from, to, block] of site.volumes) {
      expect(block, design.name + ' ' + from + ' ' + to).not.toBe(Block.Air)
    }
  }
})
