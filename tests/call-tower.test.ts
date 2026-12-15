import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { safeStand } from '../src/game/npcs/npc-ground'
import { findPath } from '../src/game/npcs/npc-path'
import { PlayerController, bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type BlockReader, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import callTower from '../src/world/prefabs/island/definitions/expeditions/call-tower'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { SPIRE, TIERS } from '../src/world/prefabs/island/parts/call-tower/roofs'
import { FLIGHTS, TOWER } from '../src/world/prefabs/island/parts/call-tower/shaft'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

const BASE = 60
const build = (seed: number, ground: number) => new IslandPrefab(callTower, [6, BASE, 1], seed,
  prefabPalette('nebelwald', callTower, seed), () => ground, undefined, seed % 4)

/** Read a tower on flat ground, remembering every cell because the route search asks for the same ones again. */
function reader(p: IslandPrefab, ground: number): BlockReader {
  const cells = new Map<string, number>()
  return (x, y, z) => {
    const key = `${x},${y},${z}`
    const block = cells.get(key) ?? p.writtenBlock([x, y, z]) ?? (y <= ground ? Block.Stone : Block.Air)
    cells.set(key, block)
    return block
  }
}

const { calling, tallies, drum, post } = TOWER
const { hall, loft } = FLIGHTS
/** Past the fire to the back stairs, round the caller's loft and up the second flight to the foot of the ladder. */
const toLadder: Vec3[] = [[0, 1, 11], [0, 1, 7], [0, 1, 4], [4, 1, 4], [4, 1, 0], [hall.foot[0], 1, hall.foot[1]],
  [hall.head[0], calling + 1, hall.head[1]], [-3, calling + 1, 3], [loft.foot[0], calling + 1, loft.foot[1]],
  [loft.head[0], tallies + 1, loft.head[1]], [0, tallies + 1, -3]]
/** Round the drum from the hatch to the chest on the far side. */
const toChest: Vec3[] = [[-post, drum + 1, -post], [-post, drum + 1, post], [-1, drum + 1, post]]

/** Climb the ladder from the stand in front of it until the feet are level with the drum room. */
function climb(p: IslandPrefab, read: BlockReader): Vec3 {
  const player = new PlayerController({ position: center(p.world(0, tallies + 1, -3)), yaw: 0, pitch: 0 }, read)
  const [tx, , tz] = center(p.world(0, 0, 0))
  const top = p.world(0, drum + 1, 0)[1]
  for (let tick = 0; tick < 600 && player.pose.position[1] < top; tick++) {
    player.pose.yaw = Math.atan2(player.pose.position[0] - tx, player.pose.position[2] - tz)
    player.step({ forward: .8, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(player.pose.position[1]).toBeGreaterThanOrEqual(top)
  const [x, , z] = p.world(-1, 0, -post)
  for (let tick = 0; tick < 240 && Math.hypot(player.pose.position[0] - x - .5, player.pose.position[2] - z - .5) > .2; tick++) {
    player.pose.yaw = Math.atan2(player.pose.position[0] - x - .5, player.pose.position[2] - z - .5)
    player.step({ forward: .8, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(Math.hypot(player.pose.position[0] - x - .5, player.pose.position[2] - z - .5)).toBeLessThanOrEqual(.2)
  return [x, top, z]
}

test('seven roofs narrow towards the spire and every course joins the next without a gap, corners included', () => {
  const roofs = [...TIERS, { ...SPIRE, wall: 0 }]
  expect(roofs).toHaveLength(7)
  for (let i = 1; i < roofs.length; i++) {
    expect(roofs[i].eave).toBeLessThanOrEqual(roofs[i - 1].eave)
    expect(roofs[i].y).toBeGreaterThan(roofs[i - 1].y + roofs[i - 1].eave - roofs[i - 1].wall - 1)
  }
  for (const seed of [0, 1, 2, 3]) {
    const p = build(seed, BASE - 1)
    const read = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z)) ?? Block.Air
    for (const { y, eave, wall } of roofs) for (let x = -eave; x <= eave; x++) for (let z = -eave; z <= eave; z++) {
      const rise = eave - Math.max(Math.abs(x), Math.abs(z))
      if (eave - rise <= wall) continue
      expect(read(x, y + rise, z), `${[x, y + rise, z]}`).not.toBe(Block.Air)
      if (rise) expect(read(x, y + rise - 1, z), `${[x, y + rise - 1, z]}`).not.toBe(Block.Air)
      if (Math.abs(x) === Math.abs(z)) expect([Block.SlateHipToe, Block.RussetHideToe]).toContain(read(x, y + rise, z) & ~3)
    }
  }
})

test('the fire can be seen from the drum through the open floors', () => {
  const p = build(3, BASE - 1)
  for (let y = 2; y <= drum; y++) for (const x of [-1, 0, 1]) expect(p.writtenBlock(p.world(x, y, 1)) ?? Block.Air).toBe(Block.Air)
})

test('every seed of the call tower leads past the fire, up two flights and the ladder to the chest under the drum', () => {
  expect(islandPrefabCatalog.regionalFor('nebelwald')).toContain(callTower)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const drop of [1, 5]) {
    const ground = BASE - drop
    const p = build(seed, ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['chop', 'sweep', 'watch', 'water'])
    const read = reader(p, ground)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    expect(tour(p, read, start, toLadder), `seed ${seed}, drop ${drop}`).toBe('angekommen')
    expect(tour(p, read, climb(p, read), toChest), `seed ${seed}, drop ${drop}`).toBe('angekommen')
    for (const { chore, at } of p.workspots) {
      expect(safeStand(read, at), chore).toBe(true)
      expect(findPath(read, center(start), at, { center: center(start), radius: 24 }), chore).toBeDefined()
    }
  }
  expect(seen.get('Dachhaut')?.size).toBe(3)
  expect(seen.get('Spitze')?.size).toBe(2)
}, 60_000)

test('a generated fog forest raises the call tower where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('call-tower', `nebelwald:Rufturm ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'nebelwald')
    p = world.terrain.prefabs.find(site => site.design === callTower)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  const chest = world!.chests.read(p!.chests[0].at)
  expect(chest.count(Item.CopperIngot)).toBe(3)
  expect(chest.count(Item.Firestarter)).toBe(1)
}, 120_000)
