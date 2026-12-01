import { expect, test } from 'vitest'
import mangroveSeed from '../src/blocks/definitions/trees/mangrove'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { safeStand } from '../src/game/npcs/npc-ground'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { headingTo } from '../src/game/npcs/npc-walker'
import type { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { bedPartner } from '../src/world/bed'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'

test('the seed shipyard belongs to the mangrove expedition pool beside the established regional sites', () => {
  const yards = islandPrefabCatalog.regionalFor('mangroven').filter(p => p.id === 'expedition-seed-shipyard')
  expect(yards).toHaveLength(1)
  expect(yards[0].site).toBe('shallows')
  expect(islandPrefabCatalog.signaturesFor('mangroven').map(p => p.id)).toEqual([
    'regional-mangroven-reef', 'regional-mangroven-waterfront',
  ])
})

test('the earlier Fundfahrt island keeps its landing and submerged sill at their original coordinates', () => {
  const terrain = new Terrain('mangroven:Fundfahrt 0~reich', undefined, 768, 'oval')
  const locations = terrain.prefabs.filter(p => p.design.family === 'regional')
    .map(p => [p.design.id, p.x, p.y, p.z, p.rotation])
  expect(locations).toContainEqual(['regional-mangroven-waterfront', -88, 31, 239, 0])
  expect(locations).toContainEqual(['regional-mangroven-reef', 187, 13, -113, 0])
})

function walk(player: PlayerController, target: Vec3) {
  const pos = player.pose.position
  const distance = () => Math.hypot(pos[0] - target[0], pos[2] - target[2])
  player.pose.yaw = headingTo(pos, target)
  for (let tick = 0; tick < 360 && distance() > .15; tick++) {
    player.step({ forward: 1, strafe: 0, jump: player.swimming, fast: false, descend: false }, SIMULATION_STEP)
  }
  expect(distance(), `walk to ${target} stopped at ${pos}`).toBeLessThan(.25)
  expect(pos[1]).toBeCloseTo(target[1], 0)
  player.stopHorizontal()
}

function use(session: Session, input: InteractionSystem, cell: Vec3, faceY: number) {
  const [x, y, z] = cell
  const eye = session.player.eye
  const target: Vec3 = [x + .5, y + faceY, z + .5]
  session.player.pose.yaw = headingTo(eye, target)
  session.player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
  input.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
}

test.each([
  { name: 'Wiegenfahrt', origin: [192, 31, 7], side: -1, pods: 2, tip: 2 },
  { name: 'Wurzelpost', origin: [-126, 31, 96], side: 1, pods: 1, tip: 4 },
])('on $name players can board from the water, take seeds to the barge and raise a tree', ({ name, origin, side, pods, tip }) => {
  const seed = `mangroven:${name}~normal`
  const world = new World('werft', seed, [], undefined, true, undefined, 512, 'oval')
  const p = world.terrain.prefabs.find(p => p.design.id === 'expedition-seed-shipyard')!
  expect([p.x, p.y, p.z]).toEqual(origin)
  expect(world.terrain.biome).toBe('mangroven')
  const l = p.length
  for (let cz = chunkOf(p.minZ - 4); cz <= chunkOf(p.maxZ + 4); cz++) {
    for (let cx = chunkOf(p.minX - 4); cx <= chunkOf(p.maxX + 4); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const center = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  expect(world.read(...p.world(0, 0, l + 9))).toBe(Block.Air)
  expect(world.read(...p.world(0, -1, l + 9))).toBe(Block.Water)
  expect(world.read(...p.world(side * 10, 9, 1))).toBe(Block.PaperLantern)
  expect(world.read(...p.world(side * 10, 9, -5))).toBe(pods === 2 ? Block.PaperLantern : Block.Air)
  expect(world.read(...p.world(0, 13, l + 4))).toBe(tip === 4 ? Block.CopperRidge + (p.rotation + 1) % 4 : Block.Air)

  const home = npcSettlements(world.terrain).find(s => s.name === p.design.name)!
  expect(home.sites.map(s => s.role)).toEqual(['gardener', 'fisher'])
  for (const resident of home.sites) {
    for (const spot of resident.workspots) expect(safeStand(world.read, spot.at)).toBe(true)
  }
  for (const x of [-3, 3]) {
    const foot = p.world(x, 3, -l + 3)
    const head = bedPartner(foot, world.read(...foot))!
    expect(world.read(...head.cell)).toBe(head.block)
  }

  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const { player } = session
  player.teleport({ position: center(0, -1, l + 9), yaw: 0, pitch: 0 })
  walk(player, center(0, 3, l + 1))
  walk(player, center(0, 3, -l + 3))
  const input = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
    useChest: cell => { session.chest = cell } })
  const chest = p.world(2, 3, -l + 1)
  use(session, input, chest, .5)
  expect(session.activeChest).toEqual(chest)
  expect(session.chestView!.slots[0]).toEqual({ id: mangroveSeed.id, count: 4 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  walk(player, center(0, 3, l + 1))
  walk(player, center(side * 11, 2, l + 1))
  const bed = p.world(side * 12, 1, l + 1)
  const root = p.world(side * 12, 2, l + 1)
  expect(world.read(...bed)).toBe(Block.Mud)
  use(session, input, bed, 1)
  expect(world.read(...root)).toBe(mangroveSeed.id)
  expect(session.inventory.count(mangroveSeed.id)).toBe(3)
  walk(player, center(side * 8, 2, l + 1))
  for (let stage = 0; stage < 3; stage++) session.island.advance(12, () => false)
  expect(world.read(...root)).toBe(Block.MangroveLog)
})
