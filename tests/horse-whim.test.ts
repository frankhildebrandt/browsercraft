import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear, PlayerController } from '../src/game/player'
import { isSolid } from '../src/blocks/catalog'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type BlockReader, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import horseWhim, { AXIS } from '../src/world/prefabs/island/definitions/expeditions/horse-whim'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { SHAFT } from '../src/world/prefabs/island/parts/horse-whim/mine'
import { CONE, HOUSE, RADIUS } from '../src/world/prefabs/island/parts/horse-whim/roof'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

/** A stop measured from the whim's axis, in the local frame of the prefab. */
const stop = ([x, y, z]: Vec3): Vec3 => [x, y, z + AXIS]
const feet = SHAFT.floor + 1

function build(seed: number, surface: (x: number, z: number) => number, base = 70) {
  return new IslandPrefab(horseWhim, [6, base, 1], seed, prefabPalette('nadelwald', horseWhim, seed), surface, undefined, seed % 4)
}

/** Steer a player to a local point with a fixed view, or straight up and down when only the height differs. */
function move(player: PlayerController, p: IslandPrefab, to: Vec3, { face, climb = 0 }: { face?: Vec3; climb?: -1 | 0 | 1 }) {
  const [tx, ty, tz] = center(p.world(...stop(to)))
  const pose = player.pose
  const gap = () => climb ? Math.abs(pose.position[1] - ty) : Math.hypot(pose.position[0] - tx, pose.position[2] - tz)
  for (let tick = 0; tick < 600 && gap() > .15; tick++) {
    const [fx, , fz] = face ? center(p.world(...stop(face))) : [tx, 0, tz]
    pose.yaw = Math.atan2(pose.position[0] - fx, pose.position[2] - fz)
    player.step({ forward: climb || .5, strafe: 0, jump: false, descend: climb < 0, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return gap() <= .15 ? undefined : `${to} bei ${pose.position.map(v => v.toFixed(2))}`
}

test('the cone and the headhouse enclose one dark room that only opens at its two doors', () => {
  for (let seed = 0; seed < 4; seed++) {
    const p = build(seed, () => 69)
    const side = p.configuration.get('Haldenseite') === 'Links' ? -1 : 1
    const doors = [[-1, 1, RADIUS], [0, 1, RADIUS], [1, 1, RADIUS], [side * HOUSE.half, 1, -17]]
    const closed = (x: number, y: number, z: number) => {
      if (doors.some(([dx, , dz]) => dx === x && dz === z)) return true
      const id = p.writtenBlock(p.world(x, y, z + AXIS))
      return id === undefined ? y <= 0 : id !== Block.Air && (isSolid(id) || id === Block.RopeCoil)
    }
    const reached = new Set<string>(), queue: Vec3[] = [[0, 1, 4]]
    while (queue.length) {
      const [x, y, z] = queue.pop()!
      const key = `${x},${y},${z}`
      if (reached.has(key) || closed(x, y, z)) continue
      reached.add(key)
      expect(Math.abs(x) <= RADIUS && z <= RADIUS && z > HOUSE.back && y < CONE[0], `offen bei ${key}`).toBe(true)
      queue.push([x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1])
    }
    expect(reached.has(`0,${feet},0`)).toBe(true)
  }
})

test('the lined mine keeps out a steep hillside and the open ground around it', () => {
  const p = build(3, (x, z) => 69 - Math.max(0, Math.round((x + z) / 5)))
  for (let y = SHAFT.floor; y < 0; y++) for (let z = SHAFT.ladder; z <= 1; z++) for (let x = -2; x <= 2; x++) {
    if (p.writtenBlock(p.world(x, y, z + AXIS)) !== Block.Air) continue
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      expect(p.writtenBlock(p.world(x + dx, y + dy, z + dz + AXIS)), `${[x, y, z]}`).not.toBeUndefined()
    }
  }
})

test('a player walks around the whim, climbs down both ladder flights to the chest and back up again', () => {
  expect(islandPrefabCatalog.regionalFor('nadelwald')).toContain(horseWhim)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const drop of [1, 4]) {
    const ground = 70 - drop
    const p = build(seed, () => ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    const read = prefabReader(p, ground)
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['hammer', 'mine', 'mine', 'stock', 'stoke'])
    for (const { at } of p.workspots) expect(safeStand(read, at)).toBe(true)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    const side = p.configuration.get('Haldenseite') === 'Links' ? -1 : 1
    const above: Vec3[] = [[0, 1, 7], [4, 1, 5], [6, 1, 2], [6, 1, -2], [3, 1, -6], [2, 1, -10], [0, 1, -10],
      [-2, 1, -11], [-3, 1, -12], [-3, 1, -17], [side * 3, 1, -17], [side * 6, 1, -17], [side * 3, 1, -17], [-1, 1, -17]]
    expect(tour(p, read, start, above.map(stop)), `seed ${seed}`).toBe('angekommen')
    descend(p, read, seed)
  }
  expect(seen.get('Dachhaut')?.size).toBe(3)
  expect(seen.get('Kegelspitze')?.size).toBe(2)
  expect(seen.get('Haldenseite')?.size).toBe(2)
}, 120_000)

/** From the landing behind the hatch down to the chest, and up again to the same landing. */
function descend(p: IslandPrefab, read: BlockReader, seed: number) {
  const { half, ladder, rest } = SHAFT
  const player = new PlayerController({ position: center(p.world(...stop([-1, 1, ladder - 1]))), yaw: 0, pitch: 0 }, read)
  const go = (to: Vec3, options = {}) => {
    expect(move(player, p, to, options), `seed ${seed}`).toBeUndefined()
    expect(Math.abs(player.pose.position[1] - p.y - to[1]), `seed ${seed}, Höhe bei ${to}`).toBeLessThan(.45)
  }
  const down = { climb: -1 as const }, up = { climb: 1 as const }
  const upperWall: Vec3 = [-half, 0, ladder - 1], lowerWall: Vec3 = [half, 0, ladder - 1]
  go([-half, 1, ladder])
  go([-half, rest + 1, ladder], { ...down, face: upperWall })
  go([half, rest + 1, ladder])
  go([half, feet, ladder], { ...down, face: lowerWall })
  expect(tour(p, read, p.world(...stop([half, feet, ladder])),
    ([[2, feet, -15], [2, feet, -12], [0, feet, -11], [0, feet, -3], [0, feet, 0], [1, feet, 0]] as Vec3[]).map(stop))).toBe('angekommen')
  go([half, rest + 1.4, ladder], { ...up, face: lowerWall })
  go([0, rest + 1, ladder])
  go([-half, rest + 1, ladder])
  go([-half, 1, ladder], { ...up, face: upperWall })
  go([-half, 1, ladder - 1])
}

test('a generated spruce island raises the whim where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('horse-whim', `nadelwald:Rossgöpel ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'nadelwald')
    p = world.terrain.prefabs.find(site => site.design === horseWhim)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.TinIngot)).toBe(5)
}, 120_000)
