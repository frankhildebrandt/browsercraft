import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { PlayerController } from '../src/game/player'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import { ALPINE_EXPEDITIONS_GENERATOR_VERSION, BRIDGED_SUMMITS_GENERATOR_VERSION, SHARED_TRAILS_GENERATOR_VERSION,
  chunkOf, columnIndex, columnKey, localOf, sameCell, type Vec3 } from '../src/world/grid'
import { islandTrailChart } from '../src/world/island-trail-chart'
import { findRockAscent } from '../src/world/rock-ascent'
import { Terrain } from '../src/world/terrain'
import { trailDistance } from '../src/world/trail-engineering'
import { isTrailSign } from '../src/world/trail-signs'

const version = ALPINE_EXPEDITIONS_GENERATOR_VERSION
const nordwand = 'a57381c1da8d8fc5~reich'

function voxels(terrain: Terrain) {
  const columns = new Map<string, Uint16Array>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) columns.set(key, terrain.generate(cx, cz))
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))]
  }
}

function walkAscent(path: readonly Vec3[], read: ReturnType<typeof voxels>) {
  const [x, y, z] = path[0]
  const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: 0, pitch: 0 }, read)
  for (let index = 1; index < path.length; index++) {
    const [fromX, fromY, fromZ] = path[index - 1], [toX, toY, toZ] = path[index]
    const rise = toY - fromY
    const stair = architectureStates.get(read(fromX, fromY + 1, fromZ))?.block.form === 'stairs'
    for (let tick = 0; ; tick++) {
      const [px, py, pz] = player.pose.position, dx = toX + .5 - px, dz = toZ + .5 - pz
      const distance = Math.hypot(dx, dz)
      if (distance < .1 && py >= toY + .96) break
      if (tick === 640) throw new Error(`Trail blocked on approach to ${path[index]} from ${player.pose.position}`)
      const descend = rise < -2 && distance < .17
      const jump = tick > 15 && (rise === 2 || (rise === 1 && !stair) || (rise === 0 && tick > 35))
      player.pose.yaw = descend ? Math.atan2(toX - fromX, toZ - fromZ) : Math.atan2(-dx, -dz)
      player.step({ forward: descend ? 0 : Math.min(.65, distance * 4), strafe: 0, fast: false, descend, jump }, 1 / 60)
    }
  }
}

test('Graubünden uses the fitted level prefab across the gap without the old V-shaped trail', () => {
  const seed = '49d48f5e79806d39~reich'
  const old = new Terrain(seed, SHARED_TRAILS_GENERATOR_VERSION, 1024, 'archipelago', 'alpen')
  expect(old.accessRoutes.some(route => route.cells.some(cell => cell.work === 'suspension'))).toBe(true)
  const terrain = new Terrain(seed, version, 1024, 'archipelago', 'alpen')
  const prefab = terrain.prefabs.find(prefab => prefab.design.id === 'summit-bridge')!
  const name = prefab.configuration.get('Brückenname')
  const crossing = terrain.accessRoutes.find(route => route.name === name && route.bridge)!
  expect(crossing).toBeDefined()
  const [arrival, departure] = crossing.bridge!
  const deck = crossing.path.slice(crossing.path.findIndex(at => sameCell(at, arrival)) + 1, -1)
  const read = voxels(terrain)
  expect(deck).toHaveLength(prefab.fit!.halfLength * 2 + 1)
  expect(deck.every(([x, y, z]) => y === prefab.y && blocks[read(x, y, z)]?.solid &&
    read(x, y + 1, z) === Block.Air && read(x, y + 2, z) === Block.Air)).toBe(true)
  expect(sameCell(crossing.path.at(-1)!, departure)).toBe(true)
  expect(terrain.accessRoutes.flatMap(route => route.cells).some(cell => cell.work === 'deck' || cell.work === 'suspension')).toBe(false)
  const [x, y, z] = deck[0], target = deck.at(-1)!
  const yaw = Math.atan2(x - target[0], z - target[2])
  const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw, pitch: 0 }, read)
  for (let tick = 0; tick < deck.length * 16; tick++) {
    if (Math.hypot(player.pose.position[0] - target[0] - .5, player.pose.position[2] - target[2] - .5) < .18) break
    player.step({ forward: 1, strafe: 0, fast: false, descend: false, jump: false }, 1 / 60)
  }
  expect(player.pose.position[0]).toBeCloseTo(target[0] + .5, 0)
  expect(player.pose.position[2]).toBeCloseTo(target[2] + .5, 0)
  expect(player.pose.position[1]).toBeCloseTo(y + 1)
}, 15000)

test('the Nordwand summit has a continuous approach from the dock over a named prefab crossing', () => {
  const terrain = new Terrain(nordwand, version, 1024, 'archipelago', 'alpen')
  const summits = terrain.prefabs.filter(prefab => prefab.design.id === 'gipfelmal')
  expect(summits.length).toBeGreaterThan(2)
  expect(new Set(summits.map(prefab => prefab.configuration.get('Gipfelname'))).size).toBe(summits.length)
  const peak = [...summits].sort((a, b) => b.y - a.y)[0]
  expect(peak.y).toBe(terrain.surface(peak.x, peak.z))
  const name = peak.configuration.get('Gipfelname')
  const route = terrain.accessRoutes.find(route => route.name === name && route.kind === 'summit')!
  expect(route.local).toBeUndefined()
  const [x, y, z] = terrain.dock.trailHead
  expect(route.path[0]).toEqual([x, y, z - 1])
  expect(route.path.slice(1).every((at, i) => trailDistance(at, route.path[i]) === 1)).toBe(true)
  const bridge = terrain.accessRoutes.find(crossing => crossing.bridge && crossing.path.every((at, i) => sameCell(at, route.path[i])))!
  expect(bridge).toBeDefined()
  const chart = islandTrailChart(terrain, [])
  expect(chart.signs.some(sign => sign.directions.some(direction => direction.name === bridge.name))).toBe(true)
  expect(chart.signs.some(sign => sign.directions.some(direction => direction.name === name && direction.pathType === 'Klettersteig'))).toBe(true)
  expect(route.cells.some(cell => cell.ladder && cell.ladder.top - cell.at[1] > 8)).toBe(true)
  walkAscent(route.path, voxels(terrain))
}, 15000)

test('the Jurakämme archipelago has a signed, dry route from the dock to the Morgenkamm summit', () => {
  const seed = 'f7666373-4364-497d-ab35-1b565c4358bd'
  const terrain = new Terrain(seed, BRIDGED_SUMMITS_GENERATOR_VERSION, 1536, 'archipelago', 'alpen')
  const name = 'Gipfel Morgenkamm'
  const summit = terrain.accessRoutes.find(route => route.kind === 'summit' && route.name === name)!
  expect(summit.local).toBeUndefined()
  const [x, y, z] = terrain.dock.trailHead
  expect(summit.path[0]).toEqual([x, y, z - 1])
  expect(summit.path.at(-1)).toEqual([-506, 279, -191])
  expect(summit.path.slice(1).every((at, i) => trailDistance(at, summit.path[i]) === 1)).toBe(true)
  const crossing = terrain.accessRoutes.find(route => route.bridge && route.path.every((at, i) => sameCell(at, summit.path[i])))!
  expect(crossing.local).toBeUndefined()
  const [arrival, departure] = crossing.bridge!
  expect([arrival, departure].every(([x, y, z]) => y > terrain.waterlineAt(x, z))).toBe(true)
  const chart = islandTrailChart(terrain, [])
  expect(chart.signs.some(sign => sign.directions.some(direction => direction.name === crossing.name))).toBe(true)
  expect(chart.signs.some(sign => sign.directions.some(direction => direction.name === name))).toBe(true)
  walkAscent(summit.path, voxels(terrain))
}, 25000)

test('Frostfjord reuses named crossings and uses its regional slate waymarks', () => {
  const terrain = new Terrain('frostfjord:Weitblick~reich', version, 768, 'archipelago', 'frostfjord')
  const bridges = terrain.prefabs.filter(prefab => prefab.fit)
  const names = new Set(bridges.map(prefab => prefab.configuration.get('Brückenname')))
  expect(names.size).toBeGreaterThan(1)
  expect(names.size).toBe(bridges.length)
  expect(names.has(undefined)).toBe(false)
  expect(terrain.prefabs.some(prefab => prefab.design.id === 'gipfelmal')).toBe(false)
  expect([...terrain.trailSignBlocks()].some(([at, block]) => block === Block.SlateTrailMarker &&
    terrain.trailDirections(at)?.some(direction => names.has(direction.name)))).toBe(true)
}, 10000)

test('Hochalmen has one summit sign where the ridge leads to a different named peak', () => {
  const terrain = new Terrain('e60e5fc5ac24bad9~reich', version, 1024, 'archipelago', 'alpen')
  const signs = [...terrain.trailSignBlocks()].filter(([, block]) => isTrailSign(block))
  const nearby = signs.filter(([[x, y, z]]) => Math.hypot(x + 113.6, y - 223.2, z + 306.1) < 32)
  expect(nearby).toHaveLength(1)
  const [[at, block]] = nearby
  expect(block).toBe(Block.AlpineTrailMarker)
  expect(terrain.trailDirections(at)).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Gipfel Drachenkuppel' }),
    expect.objectContaining({ name: 'Gipfel Wolkenkamm', pathType: 'Gratpfad' }),
  ]))
  expect(signs.filter(([, block]) => block === Block.AlpineTrailMarker).every(([at]) =>
    terrain.trailDirections(at)?.some(direction => direction.pathType === 'Gratpfad'))).toBe(true)
}, 12000)

test('a rock ascent rises gradually under a hillside and cannot climb outside it', () => {
  const start: Vec3 = [0, 32, 0], end: Vec3 = [24, 44, 0]
  const ground = (x: number, z: number): Vec3 | undefined => {
    if (x < 0 || x > 24 || Math.abs(z) > 4) return
    return [x, Math.min(46, 32 + x * 2) - (x > 22 ? 2 : 0), z]
  }
  const path = findRockAscent(start, end, ground, () => 30)!
  expect(path[0]).toEqual(start)
  expect(path.at(-1)).toEqual(end)
  expect(path.some(([x, y, z]) => ground(x, z)![1] - y >= 5)).toBe(true)
  expect(path.slice(1).every((at, i) => trailDistance(path[i], at) === 1 && Math.abs(path[i][1] - at[1]) <= 1)).toBe(true)
  expect(findRockAscent(start, end, ground, () => 42)).toBeUndefined()
})
