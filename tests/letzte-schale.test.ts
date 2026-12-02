import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import design from '../src/world/prefabs/island/definitions/alpen-expeditionen/08-letzte-schale'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

/** Check the generated masonry from natural ground to the finished floor under the house and vestibule. */
function expectSupportedFloor(world: World, p: IslandPrefab) {
  for (let z = -5; z <= 9; z++) {
    const halfWidth = z <= 5 ? 13 : 4
    for (let x = -halfWidth; x <= halfWidth; x++) {
      const [wx, floor, wz] = p.world(x, 0, z)
      const ground = world.terrain.surface(wx, wz)
      expect(ground).toBeLessThanOrEqual(floor)
      for (let y = ground; y <= floor; y++) {
        expect(blocks[world.read(wx, y, wz)]?.solid, `unsupported floor at ${wx},${y},${wz}`).toBe(true)
      }
    }
  }
}

test('the hospice supplements the historic Graubünden landmarks', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContain(design)
  expect(design.infill).toBe('afterTrails')
  const t = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  expect(t.prefabs.map(p => [p.design.name, p.x, p.y, p.z, p.rotation])).toEqual(expect.arrayContaining([
    ['Steinbockwarte', 43, 98, 115, 3], ['Lärchenjochhütte', -99, 73, 31, 3],
  ]))
})

test.each([0, 1, 2, 3])('the wick faces the reserved cloth at rotation %i', facing => {
  const p = new IslandPrefab(design, [0, 40, 0], 24, prefabPalette('alpen', design, 0), () => 39, undefined, facing)
  const lamp = p.world(3, 2, 1)
  const link = blocks[p.writtenBlock(lamp)!].useLinks![0]
  expect(lamp.map((n, axis) => n + link.offset[axis])).toEqual(p.world(3, 2, 0))
  expect(link).toMatchObject({ from: B.PilgrimBowl, to: B.ServedPilgrimBowl })
})

test.each([
  { seed: 130, at: [-42, 87, 112, 1], form: 'Dachreiter' },
  { seed: 40, at: [-124, 66, -77, 0], form: 'Quergiebel' },
])('a visitor carries the last bowl from the kitchen and returns to the trail on island $seed', ({ seed, at, form }) => {
  const world = new World('hospice', `alpen:Passlicht ${seed}~reich`, [], undefined, true, undefined, 768, 'oval')
  const p = world.terrain.prefabs.find(site => site.design === design)!
  expect([p.x, p.y, p.z, p.rotation]).toEqual(at)
  expect(p.configuration.get('Kapellendach')).toBe(form)
  const trail = world.terrain.accessRoutes.find(r => r.name === design.name)!
  expect(trail.local).toBeFalsy()
  expect(trail.path.at(-1)).toEqual(p.accessPoints[0].at)
  for (let z = chunkOf(p.minZ - 8); z <= chunkOf(p.maxZ + 8); z++) {
    for (let x = chunkOf(p.minX - 8); x <= chunkOf(p.maxX + 8); x++) {
      const col = world.terrain.generateColumn(x, z)
      world.acceptData(x, z, world.request(x, z).revision, col.data, col.oceanFloor, col.sections)
    }
  }
  expectSupportedFloor(world, p)
  const read = (x: number, y: number, z: number) => world.read(...p.world(x, y, z))
  expect(read(8, 21, 0) === B.MemorialFinial).toBe(form === 'Dachreiter')
  expect(read(8, 12, 6) === B.BronzeMedallion).toBe(form === 'Quergiebel')
  const point = (x: number, y: number, z: number) => center(p.world(x, y, z))
  const session = new Session(world.id, design.name, world.seed, 'collect', undefined, new IslandSimulation(world))
  const { player } = session, notices: string[] = []
  const input = new InteractionSystem(session, { changed() {}, notice: m => notices.push(m), fireChanged() {}, useStation() {},
    useChest: cell => { session.chest = cell } })
  function use(x: number, y: number, z: number, h: number) {
    const target = point(x, y + h, z), eye = player.eye
    player.pose.yaw = headingTo(eye, target)
    player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(eye[0] - target[0], eye[2] - target[2]))
    input.step({ mine: false, place: true, force: false, interact: true }, .25, p.world(x, y, z))
  }
  function walk(to: Vec3) {
    const pos = player.pose.position, gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
    for (let tick = 0; gap() > .1 && tick < 320; tick++) {
      player.pose.yaw = headingTo(pos, to)
      player.step({ forward: .82, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    }
    player.stopHorizontal()
    for (let i = 0; i < 20; i++) player.step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    expect(gap(), `blocked at ${pos} walking to ${to}`).toBeLessThan(.12)
    expect(Math.abs(pos[1] - to[1])).toBeLessThan(.56)
  }
  const approach = trail.path.slice(-4).map(([x, y, z]) => {
    const stair = architectureStates.get(world.read(x, y + 1, z))?.block.form === 'stairs'
    return center([x, y + (stair ? 2 : 1), z])
  })
  const route = [...approach, point(0, 1, 7), point(2, 1, 7), point(2, 1, 3), point(4, 1, 3)]
  player.teleport({ position: [...route[0]], yaw: 0, pitch: 0 })
  for (const stop of route.slice(1)) walk(stop)
  use(3, 2, 1, .2)
  expect(notices.at(-1)).toContain('noch leer')
  expect(read(3, 2, 0)).toBe(B.Air)
  const kitchen = [point(-8, 1, 3), point(-10, 1, 1), point(-10, 1, 0)]
  for (const stop of kitchen) walk(stop)
  use(-10, 1, -2, .5)
  expect(session.chestView?.slots[0]).toEqual({ id: B.PilgrimBowl, count: 1 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  expect(session.selectedId).toBe(B.PilgrimBowl)
  for (const stop of kitchen.slice(0, -1).reverse()) walk(stop)
  walk(point(5, 1, 3))
  walk(point(5, 1, -1))
  use(3, 1, 0, .99)
  expect(read(3, 2, 0)).toBe(B.PilgrimBowl)
  expect(session.inventory.count(B.PilgrimBowl)).toBe(0)
  use(3, 2, 1, .2)
  expect(read(3, 2, 0)).toBe(B.ServedPilgrimBowl)
  expect(read(3, 2, 1)).toBe(B.LitGuestWick)
  walk(point(5, 1, 2))
  walk(point(8, 1, 2))
  walk(point(8, 1, 0))
  walk(point(8, 1, 2))
  walk(point(5, 1, 2))
  for (const stop of route.slice().reverse()) walk(stop)
})
