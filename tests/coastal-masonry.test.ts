import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { WATERLINE } from '../src/world/ocean'
import breakwaters from '../src/world/prefabs/island/definitions/shore/breakwater'
import quay from '../src/world/prefabs/island/definitions/shore/breakwater/kaimauer-mit-treppe'
import rubble from '../src/world/prefabs/island/definitions/shore/breakwater/steinschuettung-am-watt'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

const at: Vec3 = [42, 34, -31]

function shore(design: typeof quay, index: number) {
  const rotation = index % 4
  const coast = (x: number, z: number) => {
    const [dx, dz] = [x - at[0], z - at[2]]
    const forward = [dz, -dx, -dz, dx][rotation]
    const side = [dx, dz, -dx, -dz][rotation]
    const bank = 4 + (index % 2 ? Math.round(side / 5) : 0)
    if (forward < bank) return forward < -2 && index % 3 === 0 ? 34 : 32
    return 29 - Math.min(3, Math.floor((forward - bank) / 2))
  }
  const site = new IslandPrefab(design, at, seedHash(`Gezeiten ${index}`),
    prefabPalette(index % 2 ? 'mediterran' : 'windklamm', design, index), coast, undefined, rotation)
  const read = (x: number, y: number, z: number) => site.writtenBlock([x, y, z]) ??
    (y <= coast(x, z) ? Block.Stone : y <= WATERLINE ? Block.Water : Block.Air)
  return { site, read }
}

test('the seeded quay joins dry land to an open mooring basin with walkable stairs', () => {
  const plans = new Set()
  const lengths = new Set()
  for (let i = 0; i < 28; i++) {
    const { site, read } = shore(quay, i)
    plans.add(site.configuration.get('Treppenlage'))
    lengths.add(site.configuration.get('Treppenstufen'))
    expect(site.accessPoints.length).toBeGreaterThan(0)
    expect(site.chests).toHaveLength(1)
    expect(site.chests[0].loot.length).toBeGreaterThan(1)
    const [cx, cy, cz] = site.chests[0].at
    const [ox, , oz] = site.world(0, 0, 0)
    const [fx, , fz] = site.world(0, 0, 1)
    expect(read(cx + fx - ox, cy, cz + fz - oz)).toBe(Block.Air)
    const { at: [x, y, z] } = site.accessPoints[0]
    const yaw = Math.PI - site.rotation * Math.PI / 2
    const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw, pitch: 0 }, read)
    const stroll = () => player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    const landing = () => player.pose.position[1] < WATERLINE + 1.1
    for (let tick = 0; tick < 280 && !landing(); tick++) stroll()
    expect(landing()).toBe(true)
    player.teleport({ ...player.pose, yaw: yaw + Math.PI })
    const returned = () => Math.hypot(player.pose.position[0] - x - .5, player.pose.position[2] - z - .5) < .35
    for (let tick = 0; tick < 280 && !returned(); tick++) stroll()
    expect(returned()).toBe(true)
  }
  expect(plans.size).toBe(3)
  expect(lengths).toEqual(new Set([2, 3, 4]))
})

test('tidal stone banks have a wide toe, a low crest and multiple seeded shapes', () => {
  const plans = new Set()
  const lengths = new Set()
  for (let i = 0; i < 28; i++) {
    const { site } = shore(rubble, i)
    plans.add(site.configuration.get('Wallverlauf'))
    lengths.add(site.configuration.get('Spannweite'))
    const above = [...site.overview()].filter(([[, y]]) => y > WATERLINE)
    const toe = [...site.overview()].filter(([[, y]]) => y === WATERLINE)
    expect(above.length).toBeGreaterThan(5)
    expect(toe.length).toBeGreaterThan(above.length)
    expect(above.every(([[, y]]) => y <= WATERLINE + 2)).toBe(true)
    expect(site.accessPoints).not.toHaveLength(0)
  }
  expect(plans.size).toBe(3)
  expect(lengths.size).toBe(3)
})

test('coastal masonry stays off high ground and away from isolated rock pools', () => {
  const high = () => 35
  const pool = (_x: number, z: number) => z >= at[2] + 3 && z <= at[2] + 6 ? 29 : 34
  for (const design of breakwaters) for (const ground of [high, pool]) {
    const site = new IslandPrefab(design, at, seedHash('Behind the coast'), prefabPalette('windklamm', design, 0), ground, undefined, 0)
    expect([...site.overview()]).toEqual([])
    expect(site.accessPoints).toEqual([])
  }
})

test('every seawall follows real tidal water, with a walk back onto dry land', () => {
  for (const design of breakwaters) {
    for (let i = 0; i < 12; i++) {
      const { site } = shore(design, i)
      expect(site.accessPoints.length, design.name).toBeGreaterThan(0)
      expect(site.accessPoints.every(({ at }) => at[1] > WATERLINE), design.name).toBe(true)
      expect([...site.overview()].some(([[, y]]) => y === WATERLINE), design.name).toBe(true)
    }
  }
})
