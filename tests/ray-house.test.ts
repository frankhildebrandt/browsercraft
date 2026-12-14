import { expect, test } from 'vitest'
import { cleatAt, reelAt, shutterAt } from '../src/blocks/families/rescue-line'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { safeStand } from '../src/game/npcs/npc-ground'
import { biomeLore } from '../src/game/npcs/lore/biomes'
import { headingTo } from '../src/game/npcs/npc-walker'
import { bodyIntersects, type Movement } from '../src/game/player'
import { loreQuests } from '../src/game/quests/lore-quests'
import { lorePlaces } from '../src/game/quests/quest-board'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { GENERATOR_VERSION, cellCoordinates, chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { isWater } from '../src/world/water-level'
import { unpackDelta } from '../src/world/voxel-delta'
import { World } from '../src/world/world'

function travel(session: Session, destination: Vec3, swim = false) {
  const { player } = session
  const step = (movement: Movement) => {
    player.step(movement, SIMULATION_STEP)
    session.island.advance(SIMULATION_STEP, cell => bodyIntersects(player.pose.position, cell))
  }
  const pos = player.pose.position
  const gap = () => Math.hypot(pos[0] - destination[0], pos[2] - destination[2])
  player.pose.pitch = 0
  for (let tick = 0; gap() > .1 && tick < 450; tick++) {
    player.pose.yaw = headingTo(pos, destination)
    step({ forward: .85, strafe: 0, jump: player.swimming, fast: false, descend: false })
  }
  player.stopHorizontal()
  for (let tick = 0; tick < (swim ? 32 : 16); tick++) step({ forward: 0, strafe: 0, jump: false, fast: false, descend: swim })
  expect(gap(), `blocked at ${pos} walking to ${destination}`).toBeLessThan(.12)
  if (swim) expect(player.swimming, `swimming at ${pos}`).toBe(true)
  else expect(pos[1], `floor at ${destination}`).toBeCloseTo(destination[1], 0)
}

/** Trace the air pocket up to the waterline, including the well around the stairs. */
function checkSeal(at: (x: number, y: number, z: number) => number) {
  const seen = new Set<string>()
  const pending: Vec3[] = [[0, -4, 5]]
  while (pending.length) {
    const cell = pending.pop()!
    if (cell[1] >= 0 || seen.has(cell.join())) continue
    seen.add(cell.join())
    const id = at(...cell)
    expect(isWater(id), `leaking hull at ${cell}`).toBe(false)
    if (id !== B.Air) continue
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      pending.push([cell[0] + dx, cell[1] + dy, cell[2] + dz])
    }
  }
}

test('the ray house joins the Kelp Coast after its original discoveries', () => {
  expect(islandPrefabCatalog.regionalFor('kelpkueste').map(p => [p.id, p.infill])).toEqual([['kelp-ray-house', 'afterTrails']])
  expect(islandPrefabCatalog.signaturesFor('kelpkueste').map(p => p.id)).toEqual([
    'regional-kelpkueste-reef', 'regional-kelpkueste-waterfront',
  ])
})

test.each([
  { lot: 1, origin: [188, 31, 75, 3], span: 33, fin: 'Gleitflug', bays: 3, reef: [38, 13, 152], watch: [188, 31, 41] },
  { lot: 7, origin: [-204, 31, 15, 1], span: 45, fin: 'Wendeschlag', bays: 5, reef: [-112, 13, 139], watch: [195, 31, 31] },
])('a swimmer boards, sends the rescue mark, answers it and returns for the line on lot $lot',
  ({ lot, origin, span, fin, bays, reef, watch }) => {
    const world = new World('rochen', `kelpkueste:Miras Lot ${lot}~normal`, [], undefined, true, undefined, 512, 'oval')
    const { terrain } = world
    const p = terrain.prefabs.find(p => p.design.id === 'kelp-ray-house')!
    expect([terrain.version, terrain.width, terrain.depth, terrain.shape, terrain.biome]).toEqual([GENERATOR_VERSION, 512, 512, 'oval', 'kelpkueste'])
    expect([p.x, p.y, p.z, p.rotation]).toEqual(origin)
    const visit = loreQuests(biomeLore.kelpkueste, lorePlaces(terrain), 0).find(q => q.id === 'q102')
    expect(visit).toMatchObject({ after: 'q101', objectives: [{ kind: 'visit', place: p.design.name, at: [p.x + .5, p.y, p.z + .5] }] })
    expect(terrain.prefabs.map(p => [p.design.id, p.x, p.y, p.z])).toEqual(expect.arrayContaining([
      ['regional-kelpkueste-reef', ...reef], ['regional-kelpkueste-waterfront', ...watch],
    ]))
    expect([...p.configuration.values()]).toEqual([span, fin, bays])
    for (let cz = chunkOf(p.minZ - 1); cz <= chunkOf(p.maxZ + 1); cz++) {
      for (let cx = chunkOf(p.minX - 1); cx <= chunkOf(p.maxX + 1); cx++) {
        const { data, sections, oceanFloor } = terrain.generateColumn(cx, cz)
        world.acceptData(cx, cz, world.request(cx, cz).revision, data, oceanFloor, sections)
      }
    }
    const at = (x: number, y: number, z: number) => world.voxelAt(...p.world(x, y, z))
    const point = (x: number, y: number, z: number): Vec3 => {
      const [wx, wy, wz] = p.world(x, y, z)
      return [wx + .5, wy, wz + .5]
    }
    checkSeal(at)
    const lifted = fin === 'Wendeschlag'
    for (const sign of [-1, 1]) expect(at(sign * (span - 1) / 2, lifted ? 13 : 7, lifted ? -6 : -3)).toBe(B.BrassPanel)
    for (let i = 0; i < bays; i++) {
      const x = 2 - 2 * bays + i * 4
      expect(at(x + 1, -2, 9)).toBe(B.Air)
      expect(at(x, -4, 10)).toBe(B.ClearBasaltWindow + p.rotation % 2)
      expect(at(x, -4, 11)).toBe(B.Water)
    }
    expect(at(5, -4, 14)).toBe(B.RibbonKelp)
    expect(p.workspots.every(spot => safeStand(world.read, spot.at))).toBe(true)
    const session = new Session(world.id, p.design.name, world.seed, 'collect', undefined, new IslandSimulation(world))
    const { player } = session
    const input = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
      useChest: cell => { session.chest = cell } })
    function use([x, y, z]: Vec3, h = .5) {
      const target = point(x, y + h, z), eye = player.eye
      player.pose.yaw = headingTo(eye, target)
      player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(eye[0] - target[0], eye[2] - target[2]))
      input.aim()
      expect(input.hit?.cell).toEqual(p.world(x, y, z))
      input.step({ mine: false, place: true, force: false, interact: true }, .25)
    }
    const stairs = point(0, 2, -6), drum = point(0, -5, 5)
    const bow = [point(3, 2, -6), point(3, 2, 2), point(3, 1, 5), point(1, 1, 8), point(0, 1, 10)]
    player.teleport({ position: point(0, -1.2, -20), yaw: 0, pitch: 0 })
    travel(session, point(0, 2, -13))
    travel(session, stairs)
    travel(session, drum)
    expect(player.swimming).toBe(false)
    expect(world.submerged(...player.eye)).toBe(false)
    expect(at(...shutterAt)).toBe(B.OxidizedCopper)
    use(reelAt)
    expect(at(...cleatAt)).toBe(B.BuoyCleat + p.rotation)
    expect(at(0, 3, 15)).toBe(B.SignalBall)
    expect(at(...shutterAt)).toBe(B.OxidizedCopper)
    travel(session, stairs)
    for (const stop of bow) travel(session, stop)
    travel(session, point(0, -1, 13), true)
    travel(session, point(1, 1, 15))
    use(cleatAt)
    expect(at(0, 3, 15)).toBe(B.SeaBeacon)
    expect(at(...shutterAt)).toBe(B.Air)
    travel(session, point(0, -1, 13), true)
    for (const stop of [...bow].reverse()) travel(session, stop)
    travel(session, stairs)
    travel(session, drum)
    travel(session, point(-4, -5, 6))
    use([-4, -4, 3])
    expect(session.chestView!.slots[0]).toEqual({ id: B.RopeCoil, count: 3 })
    expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
    session.closeChest()
    travel(session, drum)
    use(reelAt)
    expect(at(...shutterAt)).toBe(B.OxidizedCopper)
    expect(at(...reelAt)).toBe(B.RescueReel + p.rotation)
    expect(at(0, 3, 15)).toBe(B.Air)
    travel(session, stairs)
    travel(session, point(0, 2, -13))
    travel(session, point(0, -1, -20), true)
    expect(session.inventory.count(B.RopeCoil)).toBe(3)
    checkSeal(at)
    const changed = Array.from(world.snapshot(), delta => cellCoordinates(unpackDelta(delta).index))
    expect(changed.filter(cell => p.contains(cell) && p.writtenBlock(cell) !== undefined)).toEqual([])
  })
