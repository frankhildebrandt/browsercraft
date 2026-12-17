import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { headingTo } from '../src/game/npcs/npc-walker'
import type { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

function walk(player: PlayerController, to: Vec3) {
  const pos = player.pose.position
  const gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
  for (let tick = 0; tick < 480 && gap() > .1; tick++) {
    player.pose.yaw = headingTo(pos, to)
    player.step({ forward: .85, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  for (let i = 0; i < 16; i++) player.step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  expect(gap(), `blocked at ${pos} on the way to ${to}`).toBeLessThan(.12)
  expect(pos[1], `feet at ${pos}, expected ${to}`).toBeCloseTo(to[1], 0)
}

test.each([
  { seed: 0, anchor: [-77, 46, 212, 1], twin: true },
  { seed: 2, anchor: [178, 66, -65, 0], twin: false },
])('a visitor sorts, collects and sows Mara’s share on ash island $seed', ({ seed, anchor, twin }) => {
  const world = new World('vault', `aschelande:Maras Saum ${seed}~reich`, [], undefined, true, undefined, 768, 'oval')
  const p = world.terrain.prefabs.find(site => site.design.id === 'maras-seed-vault')!
  expect([p.x, p.y, p.z, p.rotation]).toEqual(anchor)
  const trail = world.terrain.accessRoutes.find(route => route.name === p.design.name)!
  expect(trail.path.at(-1)).toEqual(p.accessPoints[0].at)
  for (let cz = chunkOf(p.minZ - 8); cz <= chunkOf(p.maxZ + 8); cz++) {
    for (let cx = chunkOf(p.minX - 8); cx <= chunkOf(p.maxX + 8); cx++) {
      const { data, sections, oceanFloor } = world.terrain.generateColumn(cx, cz)
      world.acceptData(cx, cz, world.request(cx, cz).revision, data, oceanFloor, sections)
    }
  }
  const point = (x: number, y: number, z: number) => center(p.world(x, y, z))
  const read = (x: number, y: number, z: number) => world.read(...p.world(x, y, z))
  const crowns = twin ? [[-7, 26, -6, 3], [7, 23, -5, 3]] : [[-7, 15, 1, 2], [8, 18, -1, 3], [-2, 20, -8, 3]]
  for (const [x, y, z, rib] of crowns) {
    expect(read(x, y, z)).toBe(B.QuartzLantern)
    expect(read(x + rib, y + 1, z)).toBe(B.CopperPanel)
    expect(read(x + 1, y + 1, z + 2)).toBe(B.Air)
  }
  expect(read(twin ? 6 : 8, -9, -3)).toBe(B.SeedDrawer)
  expect(read(0, -11, -7)).toBe(B.Terrazzo)
  const session = new Session(world.id, p.design.name, world.seed, 'collect', undefined, new IslandSimulation(world))
  const player = session.player
  const notices: string[] = []
  const input = new InteractionSystem(session, { changed() {}, notice: m => notices.push(m), fireChanged() {}, useStation() {},
    useChest: cell => { session.chest = cell } })
  function use(x: number, y: number, z: number, aimHeight = .5) {
    const target = point(x, y + aimHeight, z), eye = player.eye
    player.pose.yaw = headingTo(eye, target)
    player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
    input.step({ mine: false, place: true, force: false, interact: true }, .25, p.world(x, y, z))
  }
  const approach = trail.path.slice(-8).filter(([x, y, z]) => !blocks[world.read(x, y + 1, z)]?.solid)
    .map(([x, y, z]) => center([x, y + 1, z]))
  expect(approach.length).toBeGreaterThan(2)
  const route = [point(0, 1, 13), point(0, -10, 1), point(0, -10, -6)]
  player.teleport({ position: [...approach[0]], yaw: 0, pitch: 0 })
  for (const stop of approach.slice(1)) walk(player, stop)
  for (const stop of route) walk(player, stop)
  const [px, py, pz] = player.pose.position
  expect(py).toBeLessThan(world.terrain.surface(Math.floor(px), Math.floor(pz)) - 4)
  use(0, -10, -10)
  expect(session.activeChest).toBeFalsy()
  use(0, -9, -9)
  expect(read(0, -9, -9)).toBe(B.SeedCapsule + 4 + p.rotation)
  expect(read(0, -10, -9)).toBe(B.SeedDrawer)
  world.set(...p.world(0, -10, -9), B.FreightCrate)
  use(0, -9, -9)
  expect(notices.at(-1)).toContain('Lade klemmt')
  expect(read(0, -9, -9)).toBe(B.SeedCapsule + 4 + p.rotation)
  world.set(...p.world(0, -10, -9), B.SeedDrawer)
  use(0, -9, -9)
  expect(read(0, -10, -9)).toBe(B.Air)
  use(0, -10, -10, .3)
  expect(session.chestView?.slots[0]).toEqual({ id: B.PoppySeedPacket, count: 2 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  use(0, -9, -9)
  expect(read(0, -10, -9)).toBe(B.SeedDrawer)
  use(0, -9, -9)
  use(0, -9, -9)
  use(0, -10, -10, .3)
  expect(session.chestView?.slots[0]).toBeNull()
  session.closeChest()
  for (const stop of route.slice(0, -1).reverse()) walk(player, stop)
  use(3, 1, 12, 1)
  expect(read(3, 2, 12)).toBe(B.AshPoppy)
  for (const stop of approach.reverse()) walk(player, stop)
  expect(session.inventory.count(B.PoppySeedPacket)).toBe(1)
})
