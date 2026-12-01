import { CABLEWAY_ROPE_HEIGHT } from '../src/world/cableway/route'
import { expect, test } from 'vitest'
import { isSolid } from '../src/blocks/catalog'
import { bodyClear } from '../src/game/player'
import { CABLEWAY_DWELL, CABLEWAY_SEATS, cablewayPlatform, cablewayRunningTime, cablewaySeat, cablewayYaw } from '../src/world/cableway/service'
import { GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walk } from './metro-walk'

test('both terminal platforms join their actual footpaths and each rope tower stands beside the cabin', () => {
  const terrain = new Terrain('Hochgrat~wild', GENERATOR_VERSION, 1024, 'oval', 'alpen')
  const [route] = terrain.cableways
  const read = terrainReader(terrain), yaw = cablewayYaw(route)
  for (const [i, station] of (['valley', 'mountain'] as const).entries()) {
    const platform = cablewayPlatform(route, station)
    expect(bodyClear(platform, read)).toBe(true)
    const points = route.approaches![i].map(([x, y, z]): Vec3 => [x + .5, y + 1, z + .5])
    const path = [platform, ...points]
    expect(Math.abs(walk(read, path)[1] - points.at(-1)![1])).toBeLessThan(.7)
    expect(walk(read, path.reverse())[1]).toBeCloseTo(platform[1], 0)
  }
  expect(route.nodes.length).toBeGreaterThan(2)
  for (const [x, y, z] of route.nodes.slice(1, -1)) {
    const mx = Math.floor(x - Math.cos(yaw) * 3.55), mz = Math.floor(z + Math.sin(yaw) * 3.55)
    for (let h = terrain.surface(mx, mz); h <= Math.ceil(y) + 1; h++) {
      expect(isSolid(read(mx, h, mz)), `mast at ${mx},${h},${mz}`).toBe(true)
    }
    expect(bodyClear([x, y - CABLEWAY_ROPE_HEIGHT, z], read)).toBe(true)
  }
})

test('all seats clear the mountain station pit and rising tower crossheads along the whole trip', () => {
  const terrain = new Terrain('Bergfahrt~reich', GENERATOR_VERSION, 1536, 'oval', 'alpen')
  const read = terrainReader(terrain)
  expect(terrain.cableways.length).toBeGreaterThan(0)
  for (const route of terrain.cableways) {
    for (let t = 0; t <= CABLEWAY_DWELL + cablewayRunningTime(route); t += .2) {
      for (let seat = 0; seat < CABLEWAY_SEATS; seat++) {
        const pos = cablewaySeat(route, t, seat)
        expect(bodyClear(pos, read), `blocked seat at ${pos}`).toBe(true)
      }
    }
  }
})
