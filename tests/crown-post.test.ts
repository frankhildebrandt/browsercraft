import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { biomeLore } from '../src/game/npcs/lore/biomes'
import { lorePlaces } from '../src/game/quests/quest-board'
import { loreQuests } from '../src/game/quests/lore-quests'
import { safeStand } from '../src/game/npcs/npc-ground'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { headingTo } from '../src/game/npcs/npc-walker'
import type { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

function walk(player: PlayerController, to: Vec3) {
  const pos = player.pose.position
  const gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
  player.pose.yaw = headingTo(pos, to)
  for (let tick = 0; tick < 360 && gap() > .15; tick++) {
    player.step({ forward: 1, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  expect(gap(), `destination ${to}, stopped at ${pos}`).toBeLessThan(.2)
  expect(pos[1], `feet at ${pos}, expected ${to}`).toBeCloseTo(to[1], 0)
}

test('Revier keeps the totem city, redwood lookout and root house at their published sites', () => {
  const terrain = new Terrain('mammutwald:Revier')
  expect(terrain.prefabs.map(p => [p.design.id, p.x, p.y, p.z, p.rotation])).toEqual(expect.arrayContaining([
    ['totem-city', 0, 35, -104, 0],
    ['regional-mammutwald-lookout', -159, 47, -42, 0],
    ['regional-mammutwald-refuge', -93, 37, 156, 2],
  ]))
})

test.each([
  { seed: 0, anchor: [64, 43, 86, 1], height: 32, spread: 8, width: 15 },
  { seed: 1, anchor: [173, 40, 13, 0], height: 38, spread: 12, width: 11 },
])('Fährwachs $seed carries one letter to the loft and back along a walkable forest route', ({ seed, anchor, height, spread, width }) => {
  const island = `mammutwald:Fährwachs ${seed}~reich`
  const world = new World('post', island, [], undefined, true, undefined, 768, 'oval')
  const p = world.terrain.prefabs.find(site => site.design.id === 'mammutwald-crown-post')!
  expect([p.x, p.y, p.z, p.rotation]).toEqual(anchor)
  expect(p.configuration.get('Zugang')).toBe('Ausgeschilderter Weg vom Bootssteg')
  for (let cz = chunkOf(p.minZ - 3); cz <= chunkOf(p.maxZ + 3); cz++) {
    for (let cx = chunkOf(p.minX - 3); cx <= chunkOf(p.maxX + 3); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const read = (x: number, y: number, z: number) => world.read(...p.world(x, y, z))
  expect(read(0, height, 0)).toBe(B.RedwoodLeaves)
  expect(read(0, height + 1, 0)).toBe(B.Air)
  expect(read(Math.round(Math.cos(.36) * spread) + 3, height - 13 + Math.round(.49 * spread),
    Math.round(Math.sin(.36) * spread))).toBe(B.RedwoodLeaves)
  expect(read(6 - width, 15, 6)).toBe(B.RedwoodLog)
  const resident = npcSettlements(world.terrain).find(s => s.name === p.design.name)!.sites[0]
  expect(resident.placeLore?.[0]).toContain('Haselnussschale')
  const visit = loreQuests(biomeLore.mammutwald, lorePlaces(world.terrain), 0).find(q => q.id === 'q102')
  expect(visit?.objectives[0]).toMatchObject({ kind: 'visit', at: p.accessPoints[0].at, place: p.design.name })
  expect(safeStand(world.read, resident.workspots[0].at)).toBe(true)

  const session = new Session(world.id, p.design.name, island, 'collect', undefined, new IslandSimulation(world))
  const { player } = session
  const notices: string[] = []
  const input = new InteractionSystem(session, { changed() {}, notice: message => notices.push(message),
    fireChanged() {}, useStation() {}, useChest: cell => { session.chest = cell } })
  function use(cell: Vec3, aimHeight: number) {
    const target: Vec3 = [cell[0] + .5, cell[1] + aimHeight, cell[2] + .5]
    player.pose.yaw = headingTo(player.eye, target)
    player.pose.pitch = Math.atan2(target[1] - player.eye[1], Math.hypot(target[0] - player.eye[0], target[2] - player.eye[2]))
    input.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
  }
  const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
  const at = (x: number, y: number, z: number) => center(p.world(x, y, z))
  const outside = center(p.accessPoints[0].at)
  outside[1]++
  player.teleport({ position: [...outside], yaw: 0, pitch: 0 })
  walk(player, at(0, 1, 12))
  walk(player, at(-2, 1, 12))
  const foot = p.world(-2, 2, 9), loft = p.world(-2, 14, 9), locker = p.world(-2, 13, 10)
  world.set(...loft, B.FreightCrate)
  use(foot, .33)
  expect(notices.at(-1)).toContain('Seil stockt')
  expect(world.read(...foot)).toBe(B.FerryLetter)
  expect(read(-2, 13, 9)).toBe(B.PaintedCedar)
  world.set(...loft, B.RopeCoil)
  use(foot, .33)
  expect([world.read(...foot), world.read(...loft), read(-2, 13, 9)]).toEqual([B.RopeCoil, B.ArrivedFerryLetter, B.Air])

  for (let tick = 0; tick < 120; tick++) session.island.advance(SIMULATION_STEP, () => false)
  const route: Vec3[] = [at(0, 1, 12), at(0, 1, 8), at(8, 7, 8), at(8, 13, 0),
    at(4, 13, 0), at(4, 13, 5), at(0, 13, 6), at(-2, 13, 7)]
  for (const point of route) walk(player, point)
  use(locker, .45)
  expect(session.activeChest).toEqual(locker)
  expect(session.chestView!.slots[0]).toEqual({ id: B.CopperLantern, count: 1 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  use(loft, .33)
  expect([world.read(...foot), world.read(...loft), read(-2, 13, 9)]).toEqual([B.FerryLetter, B.RopeCoil, B.PaintedCedar])
  use(locker, .45)
  expect(session.activeChest).toBeFalsy()
  for (const point of route.slice(0, -1).reverse()) walk(player, point)
  walk(player, at(-2, 1, 12))
  use(foot, .33)
  for (const point of route) walk(player, point)
  use(locker, .45)
  expect(session.chestView!.slots[0]).toBeNull()
  session.closeChest()
  use(loft, .33)
  for (const point of route.slice(0, -1).reverse()) walk(player, point)
  walk(player, outside)
  expect(session.inventory.count(B.CopperLantern)).toBe(1)
})
