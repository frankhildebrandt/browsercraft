import { expect, test } from 'vitest'
import { isSolid } from '../src/blocks/catalog'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import echoWall from '../src/world/prefabs/island/definitions/expeditions/echo-wall'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { DISC, DISH, MIRROR, PLAN, along, dishAxis, rearAt, skinAt, type EchoPlan } from '../src/world/prefabs/island/parts/echo-wall/layout'
import { stairFoot } from '../src/world/prefabs/island/parts/echo-wall/mirror'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

const build = (seed: number, rotation: number, ground: (x: number, z: number) => number) =>
  new IslandPrefab(echoWall, [6, 70, 1], seed, prefabPalette('gipsduenen', echoWall, seed), ground, undefined, rotation)
const planOf = (p: IslandPrefab): EchoPlan => ({
  side: p.configuration.get('Horchschale') === 'Rechts der Wand' ? -1 : 1,
  half: p.configuration.get('Wandlänge') === '23 Blöcke' ? 11 : 9,
})
const reader = (p: IslandPrefab, ground: (x: number, z: number) => number) =>
  (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= ground(x, z) ? Block.WhiteSand : Block.Air)

/** Level sand at two depths below the terrace, and a dune falling away to the east. */
const dunes = [() => 69, () => 66, (x: number) => 69 - Math.max(0, Math.min(7, Math.floor(x / 4)))]

test('the mirror is hollow in plan and in section, and its face has no gap', () => {
  for (let seed = 0; seed < 6; seed++) {
    const p = build(seed, seed % 4, dunes[1]), plan = planOf(p), { half } = plan
    const solid = (u: number, y: number, z: number) => isSolid(p.writtenBlock(p.world(along(plan, u), y, z)) ?? Block.Air)
    for (let y = 1; y <= MIRROR.top; y++) for (let u = -half; u <= half; u++) {
      if (u === 0 && y <= 2) continue // the listener's slit
      for (let z = skinAt(u, y); z <= rearAt(u); z++) expect(solid(u, y, z), `${[u, y, z]}`).toBe(true)
      // Sand may lie against the lowest row.
      if (y > 1) expect(solid(u, y, skinAt(u, y) - 1), `${[u, y]}`).toBe(false)
    }
    expect(skinAt(0, 5) - skinAt(half, 5)).toBeGreaterThanOrEqual(3)
    expect(skinAt(1, 5) - skinAt(1, 1)).toBe(2)
    expect(skinAt(1, 5) - skinAt(1, MIRROR.top)).toBe(1)
  }
})

const copperRoofs = [0, 1, 2, 3].map(turn => Block.CopperRoof + turn)

test('the listening dish is an upright round bowl that stands clear of its block and has no hole', () => {
  for (let seed = 0; seed < 8; seed++) {
    const p = build(seed, seed % 4, dunes[0]), axis = along(planOf(p), dishAxis(planOf(p)))
    const { radius, foot, rim } = DISC
    const at = (dx: number, y: number, z: number) => p.writtenBlock(p.world(axis + dx, y, z)) ?? Block.Air
    /** First cell of the shell behind the ear rod. */
    const shell = (dx: number, y: number) => {
      for (let z = rim; z <= rim + 4; z++) if (isSolid(at(dx, y, z)) && at(dx, y, z) !== Block.IronFence) return z - rim
      return undefined
    }
    const rows = Array.from({ length: 2 * radius + 1 }, (_, row) =>
      Array.from({ length: 2 * radius + 1 }, (_, dx) => shell(dx - radius, foot + row)))
    expect(rows.map(row => row.filter(depth => depth !== undefined).length)).toEqual([5, 7, 9, 11, 11, 11, 11, 11, 9, 7, 5])
    for (const [row, depths] of rows.entries()) {
      expect(depths).toEqual([...depths].reverse())
      if (row !== radius) expect(depths.slice(0, radius)).toEqual(rows[2 * radius - row].slice(0, radius))
      for (const [dx, depth] of depths.entries()) {
        // The rim is copper all round, and the two-deep shell overlaps from ring to ring.
        if (depth === 0) expect([Block.OxidizedCopper, ...copperRoofs]).toContain(at(dx - radius, foot + row, rim))
        const next = depths[dx + 1]
        if (depth !== undefined && next !== undefined) expect(Math.abs(next - depth)).toBeLessThanOrEqual(1)
      }
    }
    expect(rows[radius - 1][radius]).toBe(3)
    // Daylight shows between the disc and its block, except where the two fins and the ear rod stand.
    for (let dx = -DISH.half; dx <= DISH.half; dx++) {
      const free = ![-2, 0, 2].includes(dx)
      if (free) for (let z = DISH.front; z <= DISH.back; z++) expect(at(dx, foot - 1, z)).toBe(Block.Air)
    }
    for (let y = DISH.top + 1; y <= foot + radius; y++) expect(at(0, y, rim - 1)).toBe(Block.IronFence)
  }
})

test('the canvas and the dish keep the sky out of both rooms', () => {
  for (let seed = 0; seed < 8; seed++) {
    const p = build(seed, seed % 4, dunes[0]), plan = planOf(p), axis = dishAxis(plan)
    const covered = (u: number, z: number, from: number) => {
      for (let y = from; y <= MIRROR.top; y++) if (isSolid(p.writtenBlock(p.world(along(plan, u), y, z)) ?? Block.Air)) return true
      return false
    }
    for (let u = 1 - MIRROR.bay; u < MIRROR.bay; u++) for (let z = rearAt(0) + 1; z < PLAN.back; z++) {
      expect(covered(u, z, 3), `Horchstube ${[u, z]}, seed ${seed}`).toBe(true)
    }
    for (let u = axis - DISH.half + 1; u < axis + DISH.half; u++) for (let z = DISH.front + 1; z < DISH.back; z++) {
      expect(covered(u, z, 2), `Rufkammer ${[u, z]}, seed ${seed}`).toBe(true)
    }
  }
})

test('every seed leads past the calling stone, through the slit, onto the crown and down to the chest', () => {
  expect(islandPrefabCatalog.regionalFor('gipsduenen')).toContain(echoWall)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const ground of dunes) {
    const p = build(seed, seed % 4, ground), plan = planOf(p), { half } = plan, axis = dishAxis(plan)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['harvest', 'stock', 'sweep', 'watch', 'water'])
    const read = reader(p, ground)
    for (const { at, chore } of p.workspots) expect(safeStand(read, at), `${chore}, seed ${seed}`).toBe(true)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    const route = (points: Vec3[]) => points.map(([u, y, z]): Vec3 => [along(plan, u), y, z])
    const foot = stairFoot(plan), top = MIRROR.top + 1
    const toStone = route([[half + 1, 1, 6], [half + 1, 1, -2], [half + 1, 0, -6], [half - 3, 0, -6], [2, 0, -5], [2, 0, -4], [0, 1, -2], [0, 1, 3], [0, 1, 7]])
    // The flight follows the arc, so its visitor aims at the middle of the lane on every other step.
    const flight = [1, 3, 5, 7].map((step): Vec3 => [foot + step, step + 2, rearAt(foot + step) + 1])
    const toCrown = route([[-5, 1, 7], [foot - 1, 1, 7], [foot - 1, 1, rearAt(foot) + 1], ...flight,
      [foot + MIRROR.top - 1, top, 5], [foot + MIRROR.top - 1, top, 3], [1, top, 2]])
    expect(tour(p, read, start, toStone), `Vorfeld, seed ${seed}`).toBe('angekommen')
    expect(tour(p, read, p.world(...toStone.at(-1)!), toCrown), `Krone, seed ${seed}`).toBe('angekommen')
    const toChest = route([[4, 1, 7], [half + 1, 1, 7], [axis + 1, 1, 7], [axis + 1, -1, 3], [axis + 2, -1, 1]])
    expect(tour(p, read, p.world(...toStone.at(-1)!), toChest), `Rufkammer, seed ${seed}`).toBe('angekommen')
  }
  expect(seen.get('Horchschale')?.size).toBe(2)
  expect(seen.get('Wandlänge')?.size).toBe(2)
  expect(seen.get('Wandhaut')?.size).toBe(3)
}, 60_000)

test('a mirror that would stare into the next dune gets no approach', () => {
  const wall = (_x: number, z: number) => z < -10 ? 78 : 69
  expect(build(1, 0, wall).accessPoints).toHaveLength(0)
  expect(build(1, 0, dunes[0]).accessPoints).toHaveLength(1)
})

test('a generated dune island raises the wall and stocks the chamber', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('echo-wall', `gipsduenen:Horchmauer ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'gipsduenen')
    p = world.terrain.prefabs.find(site => site.design === echoWall)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ - 1); cz <= chunkOf(p!.maxZ + 1); cz++) {
    for (let cx = chunkOf(p!.minX - 1); cx <= chunkOf(p!.maxX + 1); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  const chest = world!.chests.read(p!.chests[0].at)
  expect(chest.count(Item.TinIngot)).toBe(2)
  expect(chest.count(p!.palette.food.item)).toBe(4)
}, 120_000)
