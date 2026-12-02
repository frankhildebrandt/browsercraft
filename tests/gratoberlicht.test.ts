import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import design from '../src/world/prefabs/island/definitions/alpen-expeditionen/07-gratoberlicht'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('the glacier lodge supplements both historic Graubünden sites', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContain(design)
  expect(design.infill).toBe('afterTrails')
  const t = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  expect(t.prefabs.map(p => [p.design.name, p.x, p.y, p.z, p.rotation])).toEqual(expect.arrayContaining([
    ['Steinbockwarte', 43, 98, 115, 3], ['Lärchenjochhütte', -99, 73, 31, 3],
  ]))
})

test.each([
  { seed: 'Gratlicht 41', at: [160, 125, 127, 2], form: 'Einzelklinge' },
  { seed: 'Firnglas 288', at: [189, 248, 21, 0], form: 'Doppelfalte' },
])('a visitor climbs from the trail, thaws and rings the bell and returns on island $seed', ({ seed, at, form }) => {
  const world = new World('lodge', `alpen:${seed}~reich`, [], undefined, true, undefined, 768, 'oval')
  const p = world.terrain.prefabs.find(site => site.design === design)!
  expect([p.x, p.y, p.z, p.rotation]).toEqual(at)
  expect(p.configuration.get('Lichtgrat')).toBe(form)
  const trail = world.terrain.accessRoutes.find(r => r.name === design.name)!
  expect(trail.local).toBeFalsy()
  expect(trail.path.at(-1)).toEqual(p.accessPoints[0].at)
  for (let z = chunkOf(p.minZ - 6); z <= chunkOf(p.maxZ + 6); z++) {
    for (let x = chunkOf(p.minX - 6); x <= chunkOf(p.maxX + 6); x++) {
      const col = world.terrain.generateColumn(x, z)
      world.acceptData(x, z, world.request(x, z).revision, col.data, col.oceanFloor, col.sections)
    }
  }
  const read = (x: number, y: number, z: number) => world.read(...p.world(x, y, z))
  expect(read(4, 17, 0) === B.RoofSkylight + p.rotation % 2).toBe(form === 'Doppelfalte')
  const point = (x: number, y: number, z: number) => center(p.world(x, y, z))
  const session = new Session(world.id, design.name, world.seed, 'collect', undefined, new IslandSimulation(world))
  const { player } = session, notes: number[] = []
  const input = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
    resonated: (_, frequency) => notes.push(frequency) })
  function use(x: number, y: number, z: number, h: number) {
    const target = point(x, y + h, z), eye = player.eye
    player.pose.yaw = headingTo(eye, target)
    player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(eye[0] - target[0], eye[2] - target[2]))
    input.step({ mine: false, place: true, force: false, interact: true }, .25, p.world(x, y, z))
  }
  function walk(to: Vec3) {
    const pos = player.pose.position, gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
    for (let tick = 0; gap() > .1 && tick < 240; tick++) {
      player.pose.yaw = headingTo(pos, to)
      player.step({ forward: .82, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    }
    player.stopHorizontal()
    for (let i = 0; i < 20; i++) player.step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    expect(gap(), `blocked at ${pos} walking to ${to}`).toBeLessThan(.12)
    expect(Math.abs(pos[1] - to[1]), `feet at ${pos}, expected ${to}`).toBeLessThan(.56)
  }
  const approach = trail.path.slice(-4).map(([x, y, z]) => {
    const stair = architectureStates.get(world.read(x, y + 1, z))?.block.form === 'stairs'
    return center([x, y + (stair ? 2 : 1), z])
  })
  const route = [...approach, point(0, 1, 8), point(0, 1, 5), point(5, 1, 5), point(6, 1, 4),
    point(6, 5, -3), point(0, 9, -3), point(-2, 9, -2)]
  player.teleport({ position: [...route[0]], yaw: 0, pitch: 0 })
  for (const stop of route.slice(1)) walk(stop)
  expect(read(-2, 12, -4)).toBe(B.FrozenArrivalBell)
  use(-2, 10, -4, .3)
  expect(read(-2, 10, -4)).toBe(B.OpenGlacierDamper)
  expect(read(-2, 12, -4)).toBe(B.ArrivalBell)
  use(-2, 12, -4, .35)
  expect(notes).toEqual([392])
  for (const stop of route.slice(0, -1).reverse()) walk(stop)
})
