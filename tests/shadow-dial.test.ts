import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import dial from '../src/world/prefabs/island/definitions/expeditions/shadow-dial'
import { World } from '../src/world/world'
import { walk } from './metro-walk'

test.each([
  { index: 0, rise: 12, span: 13, cabinet: 2 },
  { index: 7, rise: 16, span: 10, cabinet: -2 },
])('a visitor climbs the sundial, reads it and opens the wage archive on island $index', ({ index, rise, span, cabinet }) => {
  const seed = `sonnengeoden:Wanderstunde ${index}~reich`
  const world = new World('dial', seed, [], undefined, true, undefined, 768, 'oval')
  const p = world.terrain.prefabs.find(site => site.design === dial)!
  expect(p.configuration.get('Meridiantreppe')).toBe(rise)
  expect(p.configuration.get('Quadrantenausladung')).toBe(span)
  expect(p.configuration.has('Zugang')).toBe(true)
  for (let cz = chunkOf(p.minZ - 1); cz <= chunkOf(p.maxZ + 1); cz++) {
    for (let cx = chunkOf(p.minX - 1); cx <= chunkOf(p.maxX + 1); cx++) {
      const { data, sections, oceanFloor } = world.terrain.generateColumn(cx, cz)
      world.acceptData(cx, cz, world.request(cx, cz).revision, data, oceanFloor, sections)
    }
  }
  const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
  const point = (x: number, y: number, z: number) => center(p.world(x, y, z))
  const [x, y, z] = p.accessPoints[0].at
  const start = center([x, y + 1, z])
  const base = point(0, 1, 9)
  const summit = point(0, rise + 1, 8 - rise)
  const steps = Array.from({ length: rise }, (_, i) => point(0, i + 2, 8 - i))
  const top = walk(world.read, [start, base, ...steps, summit])
  expect(top[1]).toBeCloseTo(summit[1], 1)

  const session = new Session(world.id, dial.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.island.applyAtmosphere({ time: 120, weatherOverride: 'clear' })
  const notices: string[] = []
  const interact = new InteractionSystem(session, { notice: message => notices.push(message), useStation() {}, changed() {}, fireChanged() {} })
  function use(position: Vec3, target: Vec3, height: number) {
    const [tx, ty, tz] = center(target)
    const dx = position[0] - tx, dz = position[2] - tz
    session.player.teleport({ position, yaw: Math.atan2(dx, dz), pitch: Math.atan2(ty + height - position[1] - 1.62, Math.hypot(dx, dz)) })
    interact.step({ mine: false, place: true, force: false, interact: true }, .25, target)
  }
  use(top, p.world(0, rise + 1, 7 - rise), .5)
  expect(notices.pop()).toContain('12:00')
  const outside = point(span + 1, 1, 4)
  const entry = point(7, 1, -5)
  const shelf = point(cabinet, 1, -6)
  const inside = walk(world.read, [top, ...steps.reverse(), base, point(0, 1, 10), point(4, 1, 10), outside, point(span + 1, 1, -5), entry,
    point(3, 1, -5), shelf])
  expect(inside[1]).toBeCloseTo(shelf[1], 1)
  const door = p.world(cabinet, 1, -8)
  expect(world.baseAt(...p.world(cabinet, 3, -8))).toBe(Block.BronzeMedallion)
  use(inside, door, .5)
  expect(doorStates[world.baseAt(...door)]?.open).toBe(true)
  const stash = point(cabinet, 1, -10)
  const end = walk(world.read, [inside, stash])
  expect(end[1]).toBeCloseTo(stash[1], 1)
  expect(world.chests.read(p.chests[0].at).count(Item.Sunprism)).toBe(6)
})
