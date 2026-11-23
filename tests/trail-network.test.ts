import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { chunkOf, columnIndex, columnKey, LANTERN_TRAILS_GENERATOR_VERSION, localOf, type Vec3 } from '../src/world/grid'
import { islandTrailChart } from '../src/world/island-trail-chart'
import { PrefabColumn } from '../src/world/prefabs/prefab-column'
import { Terrain } from '../src/world/terrain'
import type { TrailCell } from '../src/world/graded-trail'

function voxels(terrain: Terrain) {
  const columns = new Map<string, Uint16Array>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) {
      const data = terrain.generate(cx, cz)
      new PrefabColumn(data, cx, cz).place(terrain.dock)
      columns.set(key, data)
    }
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))] ?? Block.Air
  }
}

function walk(path: readonly Vec3[], read: ReturnType<typeof voxels>) {
  const [x, y, z] = path[0]
  const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: 0, pitch: 0 }, read)
  for (const [tx, floor, tz] of path.slice(1)) {
    for (let tick = 0; tick <= 100; tick++) {
      const [px, py, pz] = player.pose.position
      const dx = tx + .5 - px, dz = tz + .5 - pz
      if (Math.hypot(dx, dz) < .06 && py >= floor + .95) break
      if (tick === 100) throw new Error(`Blocked on trail from ${player.pose.position} to ${tx},${floor},${tz}`)
      player.pose.yaw = Math.atan2(-dx, -dz)
      player.step({ forward: Math.min(.6, Math.hypot(dx, dz) * 4), strafe: 0, fast: false, descend: false, jump: false }, 1 / 60)
    }
  }
}

const floor = ({ at }: TrailCell) => at

test('a named ridge joins two summits and both names appear on the same waymarker', () => {
  const terrain = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  const ridge = terrain.accessRoutes.find(route => route.kind === 'ridge')!
  expect(ridge).toBeDefined()
  const summits = terrain.hikingTrails.filter(trail => trail.name === ridge.from || trail.name === ridge.name)
  expect(summits).toHaveLength(2)
  expect(new Set(summits.map(trail => trail.cross.configuration.get('Gipfelname'))).size).toBe(2)
  const chart = islandTrailChart(terrain, [])
  expect(chart.signs.some(sign => [ridge.from, ridge.name].every(name => sign.directions.some(entry => entry.name === name)))).toBe(true)
  expect(chart.paths.some(path => path[0][0] === ridge.path[0][0] + .5 && path[0][1] === ridge.path[0][2] + .5 &&
    path.at(-1)![0] === ridge.path.at(-1)![0] + .5 && path.at(-1)![1] === ridge.path.at(-1)![2] + .5)).toBe(true)
  walk(ridge.cells.map(floor), voxels(terrain))
})

test.each([
  ['urban:Quartier 0~normal', 512, 'square'],
  ['nadelwald:Kronen 0~reich', 768, 'wild'],
] as const)('the dock network reaches actual building entrances in %s', (seed, width, shape) => {
  const terrain = new Terrain(seed, undefined, width, shape)
  const routes = terrain.accessRoutes.filter(route => route.kind === 'building')
  expect(routes.length).toBeGreaterThanOrEqual(2)
  const [x, y, z] = terrain.dock.trailHead
  expect(routes.every(route => route.path[0].join() === [x, y, z - 1].join())).toBe(true)
  const entries = terrain.prefabs.flatMap(prefab => prefab.accessPoints.map(({ at }) => at.join()))
  expect(routes.every(route => entries.includes(route.path.at(-1)!.join()))).toBe(true)
  const chart = islandTrailChart(terrain, [])
  expect(chart.signs.some(sign => routes.every(route => sign.directions.some(entry => entry.name === route.name)))).toBe(true)
  expect(chart.signs.some(sign => new Set(sign.directions.map(({ dx, dz }) => `${dx},${dz}`)).size > 1)).toBe(true)
  walk(routes[0].path, voxels(terrain))
  expect(new Terrain(seed, undefined, width, shape).accessRoutes).toEqual(terrain.accessRoutes)
  expect(new Terrain(seed, LANTERN_TRAILS_GENERATOR_VERSION, width, shape).accessRoutes).toHaveLength(0)
})

test('the engineered passage retains its roof, lights the tunnel and anchors the deck across the gap', () => {
  const terrain = new Terrain('grauweite:Landweg 6~reich', undefined, 768, 'oval')
  const route = terrain.accessRoutes.find(route => route.name === 'Schalenhof der Grauweite')!
  const tunnel = route.cells.filter(cell => cell.work === 'tunnel')
  const deck = route.cells.filter(cell => cell.work === 'deck')
  expect(tunnel.length).toBeGreaterThan(12)
  expect(deck.length).toBeGreaterThan(8)
  const read = voxels(terrain)
  for (const { at: [x, y, z] } of tunnel) {
    expect(read(x, y + 2, z)).toBe(Block.Air)
    expect(blocks[read(x, y + 5, z)]?.solid).toBe(true)
    expect(terrain.sampleSurface(x, z)[0]).toBe(terrain.surface(x, z))
  }
  expect(tunnel.filter(({ at: [x, y, z] }) => blocks[read(x, y + 4, z)]?.light).length).toBeGreaterThan(2)
  const beams = new Set<number>([Block.WindAshlar, Block.AcaciaLog, Block.Log])
  expect(tunnel.some(({ at: [x, y, z] }) => beams.has(read(x, y + 5, z)))).toBe(true)
  const pillar = deck.find(cell => cell.columnSupport)!
  const [x, y, z] = pillar.at
  expect(read(x, y - 1, z)).toBe(Block.Stone)
  expect(deck.some(({ at: [dx, dy, dz], columnSupport }) => !columnSupport && !blocks[read(dx, dy - 1, dz)]?.solid)).toBe(true)
  walk(route.cells.map(floor), read)
  walk(route.cells.map(floor).reverse(), read)
})
