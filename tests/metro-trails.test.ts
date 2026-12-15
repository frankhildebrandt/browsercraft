import { expect, test } from 'vitest'
import type { Vec3 } from '../src/world/grid'
import { islandTrailChart } from '../src/world/island-trail-chart'
import { metroWalkingLanding } from '../src/world/metro/walking-access'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walk, walkStairs } from './metro-walk'

const standingOn = ([x, y, z]: Vec3): Vec3 => [x + .5, y + 1, z + .5]

test('the walking network charts and signs both stations on a city line', () => {
  const terrain = new Terrain('Auengleis10~wild', undefined, 512, 'oval', 'urban')
  const stops = terrain.metro!.network.stops.filter(stop => stop.sharedEntrance === undefined)
  expect(stops).toHaveLength(2)
  const routes = terrain.accessRoutes
  const chart = islandTrailChart(terrain, [])
  const read = terrainReader(terrain)
  for (const stop of stops) {
    const name = `U-Bahn · ${stop.name}`
    const route = routes.find(route => route.name === name)
    expect(route, name).toBeDefined()
    expect(chart.signs.some(sign => sign.directions.some(direction => direction.name === name))).toBe(true)
    const path = route!.path.slice(-8).map(standingOn)
    const destination = stop.surface ? stop.platform : stop.entrance
    expect(walk(read, [...path, stop.entrance, destination])[1]).toBeCloseTo(destination[1])
    if (!stop.surface) walkStairs(read, stop, false)
  }
})

test('the metro reaches the wind station without replacing its entrance steps', () => {
  const terrain = new Terrain('windnadeln:Expedition 0~reich', undefined, 1024, 'oval')
  const wind = terrain.prefabs.find(p => p.design.id === 'expedition-wind-station')!
  const stop = terrain.metro!.network.stops.find(stop => stop.name === wind.design.name)!
  const route = terrain.accessRoutes.find(route => route.name === `U-Bahn · ${stop.name}`)!
  const read = terrainReader(terrain)
  const [{ at: [x, y, z], outward: [dx, dz] }] = wind.accessPoints
  const first: Vec3 = [x - dx, y, z - dz]
  expect(read(...first)).toBe(wind.writtenBlock(first))
  expect(route.path.at(-1)).toEqual(metroWalkingLanding(stop))
  const path = route.path.slice(-6).map(standingOn)
  expect(walk(read, [...path, stop.entrance])[1]).toBeCloseTo(stop.entrance[1])
  walkStairs(read, stop, false)
})

test('a station on a high ridge reuses the established mountain trail', () => {
  const terrain = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  const stop = terrain.metro!.network.stops.find(stop => stop.name === 'Nordgarten')!
  const landing = metroWalkingLanding(stop)
  const route = terrain.accessRoutes.find(route => route.name === 'U-Bahn · Nordgarten')
  expect(route?.path.at(-1)).toEqual(landing)
  const ridge = terrain.accessRoutes.find(route => route.kind === 'ridge' && route.name === stop.trail)!
  expect(route?.path).toEqual(ridge.path.slice(0, ridge.path.findIndex(at => at.join() === landing.join()) + 1))
  expect(islandTrailChart(terrain, []).signs.some(sign =>
    sign.directions.some(direction => direction.name === 'U-Bahn · Nordgarten'))).toBe(true)
})

test('pavilion and viaduct approaches meet their entrances while transfers share their footpath', () => {
  const terrain = new Terrain('Rosenholm~wild', undefined, 1536, 'wild', 'tafelkrone')
  const routes = terrain.accessRoutes.filter(route => route.kind === 'metro')
  const { stops } = terrain.metro!.network
  expect(stops.some(stop => stop.sharedEntrance !== undefined)).toBe(true)
  expect(routes).toHaveLength(stops.filter(stop => stop.sharedEntrance === undefined).length)
  const chart = islandTrailChart(terrain, [])
  const read = terrainReader(terrain)
  for (const name of ['Nordweide', 'Westpforte']) {
    const stop = stops.find(stop => stop.name === name)!
    const route = routes.find(route => route.name === `U-Bahn · ${name}`)!
    const trail = route.path.slice(-5).map(standingOn)
    expect(chart.signs.some(sign => sign.directions.some(direction => direction.name === route.name))).toBe(true)
    const at = walk(read, [...trail, stop.entrance, ...(stop.surface ? [stop.platform] : [])])
    expect(at[1]).toBeCloseTo(stop.surface ? stop.platform[1] : stop.entrance[1])
    if (!stop.surface) walkStairs(read, stop, false)
  }
})

test.each([
  ['Bergbogen~wild', 3072, 'archipelago', 'kreidebruch'],
  ['birkenhain:Expedition 1~reich', 1024, 'oval', 'birkenhain'],
  ['nadelwald:Expedition 0~reich', 1024, 'oval', 'nadelwald'],
  ['kelpkueste:Expedition 0~reich', 1024, 'oval', 'kelpkueste'],
] as const)('%s signs walkable local station paths without drawing them from the harbor', (seed, width, shape, biome) => {
  const terrain = new Terrain(seed, undefined, width, shape, biome)
  const { stops } = terrain.metro!.network
  const routes = terrain.accessRoutes.filter(route => route.kind === 'metro')
  expect(routes).toHaveLength(stops.filter(stop => stop.sharedEntrance === undefined).length)
  const local = routes.filter(route => route.local)
  expect(local.length).toBeGreaterThan(0)
  const chart = islandTrailChart(terrain, [])
  const names = new Set(chart.signs.flatMap(sign => sign.directions.map(direction => direction.name)))
  const [x, y, z] = terrain.dock.trailHead
  const read = terrainReader(terrain)
  for (const route of local) {
    expect(route.path[0]).not.toEqual([x, y, z - 1])
    expect(names.has(route.name)).toBe(true)
    const stop = stops.find(s => s.sharedEntrance === undefined && route.name === `U-Bahn · ${s.name}`)!
    expect(route.path.at(-1)).toEqual(metroWalkingLanding(stop))
    const path = route.path.map(standingOn)
    expect(walk(read, [...path, stop.entrance])[1]).toBeCloseTo(stop.entrance[1])
  }
})
