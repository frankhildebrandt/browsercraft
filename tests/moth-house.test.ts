import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { safeStand } from '../src/game/npcs/npc-ground'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { headingTo } from '../src/game/npcs/npc-walker'
import type { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { World } from '../src/world/world'
import { Terrain } from '../src/world/terrain'

test('the published Lichterhain expedition keeps its grove, court and refuge in place', () => {
  const terrain = new Terrain('daemmerhain:Expedition 0~reich', undefined, 1024, 'oval')
  const locations = terrain.prefabs.map(p => [p.design.id, p.x, p.y, p.z, p.rotation])
  expect(locations).toEqual(expect.arrayContaining([
    ['expedition-gloam-grove', 118, 44, -164, 2],
    ['regional-daemmerhain-refuge', 2, 48, -192, 1],
    ['regional-daemmerhain-court', -10, 54, -80, 0],
  ]))
})

function walk(player: PlayerController, destination: Vec3) {
  const pos = player.pose.position
  const distance = () => Math.hypot(pos[0] - destination[0], pos[2] - destination[2])
  player.pose.yaw = headingTo(pos, destination)
  for (let tick = 0; tick < 480 && distance() > .15; tick++) {
    player.step({ forward: 1, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  expect(distance(), `walk to ${destination} stopped at ${pos}`).toBeLessThan(.25)
  expect(pos[1]).toBeCloseTo(destination[1], 0)
}

test.each([
  { seed: 0, origin: [203, 42, -120], span: 35, rise: 5, teeth: 2 },
  { seed: 9, origin: [-77, 40, -39], span: 29, rise: 9, teeth: 3 },
])('Dochtwache $seed has a walkable house, distinct roof geometry and a reusable lamp cache', ({ seed, origin, span, rise, teeth }) => {
  const island = `daemmerhain:Dochtwache ${seed}~reich`
  const world = new World('wick', island, [], undefined, true, undefined, 768, 'oval')
  const ids = world.terrain.prefabs.map(p => p.design.id)
  expect(ids).toEqual(expect.arrayContaining(['expedition-gloam-grove', 'regional-daemmerhain-court', 'regional-daemmerhain-refuge']))
  const p = world.terrain.prefabs.find(p => p.design.id === 'expedition-moth-house')!
  expect([p.x, p.y, p.z]).toEqual(origin)
  expect(p.configuration.get('Zugang')).toBe('Ausgeschilderter Weg vom Bootssteg')
  for (let cz = chunkOf(p.minZ - 2); cz <= chunkOf(p.maxZ + 2); cz++) {
    for (let cx = chunkOf(p.minX - 2); cx <= chunkOf(p.maxX + 2); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const read = (x: number, y: number, z: number) => world.read(...p.world(x, y, z))
  for (const side of [-1, 1]) {
    const tip = side * (span - 1) / 2
    expect(read(tip, 6 + rise, 15)).toBe(Block.BasaltBricks)
    expect(read(tip + side, 6 + rise, 15)).toBe(Block.Air)
    expect(read(side * (1 + 2 * teeth), 9 + 2 * teeth, p.length + teeth)).toBe(Block.SporeLantern)
  }

  const resident = npcSettlements(world.terrain).find(home => home.name === p.design.name)!.sites[0]
  expect(resident.role).toBe('stargazer')
  expect(resident.placeLore?.some(story => story.includes('Messinggriff'))).toBe(true)
  expect(safeStand(world.read, resident.workspots[0].at)).toBe(true)
  expect(read(3, 3, -2)).toBe(Block.SilkCocoons)

  const session = new Session(world.id, p.design.name, island, 'collect', undefined, new IslandSimulation(world))
  const { player } = session
  const input = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
    useChest: cell => { session.chest = cell } })
  function use(cell: Vec3, height: number) {
    const target: Vec3 = [cell[0] + .5, cell[1] + height, cell[2] + .5]
    player.pose.yaw = headingTo(player.eye, target)
    player.pose.pitch = Math.atan2(target[1] - player.eye[1], Math.hypot(target[0] - player.eye[0], target[2] - player.eye[2]))
    input.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
  }
  const [ax, ay, az] = p.accessPoints[0].at
  const approach: Vec3 = [ax + .5, ay + 1, az + .5]
  player.teleport({ position: [...approach], yaw: 0, pitch: 0 })
  const panelZ = 1 - p.length
  const [sx, sy, sz] = p.world(0, 1, panelZ + 3)
  walk(player, [sx + .5, sy, sz + .5])
  const pull = p.world(0, 2, panelZ), chest = p.world(0, 1, panelZ - 1)
  const eyes = () => [-2, 2].map(x => read(x, 4, panelZ))
  expect(eyes()).toEqual([Block.PolishedObsidian, Block.PolishedObsidian])
  use(chest, .45)
  expect(session.activeChest).toBeFalsy()
  use(pull, .3)
  expect(eyes()).toEqual([Block.Witchglass, Block.Witchglass])
  expect(read(0, 1, panelZ)).toBe(Block.Air)
  use(chest, .45)
  expect(session.activeChest).toEqual(chest)
  expect(session.chestView!.slots[0]).toEqual({ id: Block.CopperLantern, count: 2 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  use(pull, .3)
  expect(eyes()).toEqual([Block.PolishedObsidian, Block.PolishedObsidian])
  expect(read(0, 1, panelZ)).toBe(Block.BrambleRelief)
  use(pull, .3)
  use(chest, .45)
  expect(session.chestView!.slots[0]).toBeNull()
  expect(session.inventory.count(Block.CopperLantern)).toBe(2)
  session.closeChest()
  walk(player, approach)
})
