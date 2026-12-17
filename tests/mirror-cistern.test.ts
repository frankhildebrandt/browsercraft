import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { headingTo } from '../src/game/npcs/npc-walker'
import type { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { waterStrength } from '../src/world/water-level'
import { World } from '../src/world/world'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import design from '../src/world/prefabs/island/definitions/expeditions/mirror-cistern'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'

test('the Karstrose is an additional Marmorkarst discovery', () => {
  const designs = islandPrefabCatalog.designs.filter(p => p.id === 'mirror-cistern')
  expect(designs).toHaveLength(1)
  expect(islandPrefabCatalog.regionalFor('marmorkarst')).toContain(designs[0])
  expect(designs[0].infill).toBe(true)
})

test.each([
  { seed: 0, sites: [
    ['regional-marmorkarst-terrace', 61, 75, 18, 3], ['regional-marmorkarst-court', 150, 61, 115, 1],
    ['landmark-gipfelwarte', -123, 73, 29, 1],
  ] },
  { seed: 5, sites: [['regional-marmorkarst-court', -73, 60, 71, 1], ['landmark-gipfelwarte', 96, 70, -110, 0]] },
])('the published Himmelskuppel $seed keeps its established landmarks', ({ seed, sites }) => {
  const terrain = new Terrain(`marmorkarst:Himmelskuppel ${seed}~reich`, undefined, 768, 'oval')
  expect(terrain.prefabs.map(p => [p.design.id, p.x, p.y, p.z, p.rotation])).toEqual(expect.arrayContaining(sites))
})

test.each([0, 1, 2, 3])('mirror bearing %i switches exactly the eight inlays in its own chamber', facing => {
  const p = new IslandPrefab(design, [0, 50, 0], 24, prefabPalette('marmorkarst', design, 0), () => 49, undefined, facing)
  const mirror = p.world(2, -9, -8)
  const id = p.writtenBlock(mirror)!
  const lit = blocks[id].useReplacement!
  const links = blocks[id].useLinks!
  expect(links).toHaveLength(8)
  for (const { offset: [x, y, z], from, to } of links) {
    expect(p.writtenBlock([mirror[0] + x, mirror[1] + y, mirror[2] + z])).toBe(from)
    expect(to).toBe(Block.Rimeglass)
  }
  expect(blocks[lit].useReplacement).toBe(id)
  expect(blocks[lit].useLinks).toEqual(links.map(({ offset, from, to }) => ({ offset, from: to, to: from })))
  expect(blocks[lit].parts).not.toEqual(blocks[id].parts)
})

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

function walkTo(player: PlayerController, destination: Vec3) {
  const pos = player.pose.position
  const gap = () => Math.hypot(pos[0] - destination[0], pos[2] - destination[2])
  for (let tick = 0; gap() > .1 && tick < 450; tick++) {
    player.pose.yaw = headingTo(pos, destination)
    player.step({ forward: .85, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  for (let tick = 0; tick < 16; tick++) player.step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  expect(gap(), `blocked at ${pos} walking to ${destination}`).toBeLessThan(.12)
  expect(pos[1]).toBeCloseTo(destination[1], 0)
}

test.each([
  { seed: 47, origin: [-83, 38, -112], petals: 7, form: 'Schalenrose', half: 10 },
  { seed: 119, origin: [-52, 39, 134], petals: 5, form: 'Kelchrose', half: 8 },
])('a visitor descends, lights the mirror, floods the silver marks and walks home on island $seed',
  ({ seed, origin, petals, form, half }) => {
    const world = new World('cistern', `marmorkarst:Merets Probe ${seed}~reich`, [], undefined, true, undefined, 768, 'oval')
    const p = world.terrain.prefabs.find(p => p.design.id === 'mirror-cistern')!
    expect([p.x, p.y, p.z]).toEqual(origin)
    expect(world.terrain.prefabs.map(p => p.design.id)).toEqual(expect.arrayContaining(['regional-marmorkarst-court', 'regional-marmorkarst-terrace']))
    expect([...p.configuration.values()]).toEqual([petals, form, half, 'Ausgeschilderter Weg vom Bootssteg'])
    for (let cz = chunkOf(p.minZ - 3); cz <= chunkOf(p.maxZ + 3); cz++) {
      for (let cx = chunkOf(p.minX - 3); cx <= chunkOf(p.maxX + 3); cx++) {
        const { data, sections, oceanFloor } = world.terrain.generateColumn(cx, cz)
        world.acceptData(cx, cz, world.request(cx, cz).revision, data, oceanFloor, sections)
      }
    }
    const at = (x: number, y: number, z: number) => world.read(...p.world(x, y, z))
    const radius = form === 'Schalenrose' ? 13 : 9.5
    const rim = Array.from({ length: 72 }, (_, i) => {
      const angle = 2 * Math.PI * i / 72
      const x = Math.round(radius * Math.cos(angle)), z = -4 + Math.round(radius * Math.sin(angle))
      return Array.from({ length: 15 }, (_, j) => at(x, 6 + j, z)).some(id => id !== Block.Air)
    })
    expect(rim.filter((solid, i) => solid && !rim[(i + rim.length - 1) % rim.length])).toHaveLength(petals)
    expect(at(half, -10, -5)).toBe(Block.BasinMosaic)
    expect(at(half - 1, -10, -5)).toBe(Block.Air)
    const point = (x: number, y: number, z: number) => center(p.world(x, y, z))
    const [ax, ay, az] = p.accessPoints[0].at
    const path = center([ax, ay + 1, az])
    const trail = world.terrain.accessRoutes.find(r => r.name === p.design.name)!
    expect(trail.path.at(-1)).toEqual(p.accessPoints[0].at)
    const [tx, ty, tz] = trail.path.at(-5)!
    const outside = center([tx, ty + 1, tz])
    const session = new Session(world.id, p.design.name, world.seed, 'collect', undefined, new IslandSimulation(world))
    const { player } = session
    const input = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
      useChest: cell => { session.chest = cell } })
    function use(x: number, y: number, z: number) {
      const target = point(x, y + .5, z), eye = player.eye
      player.pose.yaw = headingTo(eye, target)
      player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(eye[0] - target[0], eye[2] - target[2]))
      input.step({ mine: false, place: true, force: false, interact: true }, .25, p.world(x, y, z))
    }
    const route = [path, point(0, 1, 13), point(0, -11, 0), point(3, -11, 0), point(3, -11, -6), point(2, -11, -6)]
    player.teleport({ position: [...outside], yaw: 0, pitch: 0 })
    for (const stop of route) walkTo(player, stop)
    const [px, py, pz] = player.pose.position
    expect(py).toBeLessThan(world.terrain.surface(Math.floor(px), Math.floor(pz)) - 4)
    const marks = () => [[-2, -4], [0, -2], [2, -4]].map(([x, z]) => waterStrength(world.voxelAt(...p.world(x, -12, z))) > 0)
    for (let tick = 0; tick < 12; tick++) world.water.advance(1 / 15)
    expect(marks()).toEqual([false, false, false])
    use(2, -9, -8)
    expect(at(2, -9, -8)).toBe(Block.CisternMirror + 4 + p.rotation)
    for (const [x, z] of [[-2, -4], [0, -2], [2, -4]]) expect(at(x, -13, z)).toBe(Block.Rimeglass)
    expect(at(0, -7, -14)).toBe(Block.Rimeglass)
    use(0, -10, -8)
    expect(at(0, -10, -8)).toBe(Block.OpenSalternValve)
    for (let tick = 0; tick < 100; tick++) world.water.advance(1 / 15)
    expect(marks()).toEqual([true, true, true])
    use(2, -9, -8)
    expect(at(2, -9, -8)).toBe(Block.CisternMirror + p.rotation)
    expect(at(0, -13, -2)).toBe(Block.SilverRelief)
    expect(at(0, -7, -14)).toBe(Block.SilverRelief)
    const chestStop = point(half - 3, -11, -8)
    walkTo(player, point(half - 3, -11, -6))
    walkTo(player, chestStop)
    use(half - 2, -11, -10)
    expect(session.chestView!.slots[0]).toEqual({ id: Block.CeramicJug, count: 3 })
    expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
    session.closeChest()
    walkTo(player, point(half - 3, -11, -6))
    for (const stop of route.reverse()) walkTo(player, stop)
    walkTo(player, outside)
    expect(session.inventory.count(Block.CeramicJug)).toBe(3)
  })
