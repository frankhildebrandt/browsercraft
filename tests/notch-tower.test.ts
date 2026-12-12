import { expect, test } from 'vitest'
import { findPath } from '../src/game/npcs/npc-path'
import { safeStand } from '../src/game/npcs/npc-ground'
import { npcRoles } from '../src/game/npcs/npc-roles'
import { bodyClear } from '../src/game/player'
import { blocks } from '../src/blocks/catalog'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import notchTower from '../src/world/prefabs/island/definitions/expeditions/notch-tower'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { FLOORS, TOWER } from '../src/world/prefabs/island/parts/notch-tower/shaft'
import { FLIGHTS, flightEnds } from '../src/world/prefabs/island/parts/notch-tower/stairs'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

type Surface = (x: number, z: number) => number

const BASE = 90
const at = [6, BASE, 1] as const
const build = (seed: number, surface: Surface) => new IslandPrefab(notchTower, [...at], seed,
  prefabPalette('zedernhochland', notchTower, seed), surface, undefined, seed % 4)

/** Ground that falls `fall` blocks from the approach to the valley side behind the tower. */
function hillside(rotation: number, fall: number): Surface {
  const [dx, dz] = ([[0, 1], [-1, 0], [0, -1], [1, 0]] as const)[rotation]
  return (x, z) => {
    const forward = (x - at[0]) * dx + (z - at[2]) * dz
    return BASE - 1 - Math.max(0, Math.min(fall, Math.round((8 - forward) * fall / 18)))
  }
}

/** Read a tower on its ground, remembering every cell because the route search asks for the same ones again. */
function reader(p: IslandPrefab, surface: Surface) {
  const cells = new Map<string, number>()
  return (x: number, y: number, z: number) => {
    const key = `${x},${y},${z}`
    const known = cells.get(key)
    if (known !== undefined) return known
    const block = p.writtenBlock([x, y, z]) ?? (y <= surface(x, z) ? Block.Stone : Block.Air)
    cells.set(key, block)
    return block
  }
}

/** Through the door, up all four flights and out onto the gallery, ending in front of the chest. */
function route(): Vec3[] {
  const stops: Vec3[] = [[0, 1, 6], [0, 1, 3], [-1, 1, 2]]
  for (let flight = 0; flight < FLIGHTS; flight++) {
    const { foot, head } = flightEnds(flight)
    stops.push([foot[0], FLOORS[flight] + 1, foot[1]], [head[0], FLOORS[flight + 1] + 1, head[1]])
  }
  const y = TOWER.crown + 1
  return [...stops, [-2, y, 0], [-5, y, 0], [-5, y, -5], [0, y, -5], [5, y, -5], [5, y, 5], [-5, y, 5], [-5, y, 0],
    [-2, y, 0], [-1, y, -1], [1, y, -2], [2, y, -2]]
}

test('every tread keeps three clear blocks above it and the roof closes over the attic', () => {
  for (const seed of [0, 1, 2, 3]) {
    const p = build(seed, () => BASE - 1)
    const read = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z)) ?? Block.Air
    for (let flight = 0; flight < FLIGHTS; flight++) {
      const { foot, head } = flightEnds(flight)
      for (let step = 1; step <= TOWER.storey; step++) {
        const x = foot[0] + Math.sign(head[0] - foot[0]) * step, z = foot[1] + Math.sign(head[1] - foot[1]) * step
        const y = FLOORS[flight] + step
        expect(blocks[read(x, y, z)].render, `${[x, y, z]}`).toBe('architecture')
        for (let up = 1; up <= 3; up++) expect(read(x, y + up, z), `${[x, y + up, z]}`).toBe(Block.Air)
      }
    }
    // Air that reaches the eaves from outside must not find a way into the attic.
    const { eaves, eave } = TOWER
    const seen = new Set<string>(), open: Vec3[] = [[eaves + 1, eave, eaves + 1]]
    for (const [x, y, z] of open) {
      const key = `${x},${y},${z}`
      if (Math.max(Math.abs(x), Math.abs(z)) > eaves + 1 || y < eave || y > eave + eaves + 1 || seen.has(key)) continue
      if (read(x, y, z) !== Block.Air) continue
      seen.add(key)
      open.push([x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1])
    }
    expect(seen.has(`0,${eave + eaves + 1},0`)).toBe(true)
    expect(seen.has(`1,${eave + 1},1`)).toBe(false)
  }
})

test('every seed of the notch tower leads up four flights, round the gallery and to the chest', () => {
  expect(islandPrefabCatalog.regionalFor('zedernhochland')).toContain(notchTower)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) {
    const grounds: Surface[] = [() => BASE - 1, () => BASE - 5, hillside(seed % 4, 11)]
    for (const [index, surface] of grounds.entries()) {
      const p = build(seed, surface)
      for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
      expect(p.accessPoints).toHaveLength(1)
      expect(p.chests).toHaveLength(1)
      expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['chop', 'hammer', 'stock', 'watch'])
      const read = reader(p, surface)
      const start = accessStart(p)
      expect(bodyClear(center(start), read)).toBe(true)
      expect(tour(p, read, start, route()), `seed ${seed}, Gelände ${index}`).toBe('angekommen')
      for (const { chore, at: spot } of p.workspots) {
        expect(safeStand(read, spot), chore).toBe(true)
        expect(findPath(read, center(start), spot, { center: center(start), radius: 22 }), chore).toBeDefined()
      }
    }
  }
  for (const role of notchTower.residents!) expect(npcRoles[role].chores.some(chore => ['chop', 'hammer', 'stock', 'watch'].includes(chore))).toBe(true)
  for (const feature of ['Dachdeckung', 'Kronengang', 'Bretterdarre']) expect(seen.get(feature)?.size, feature).toBe(2)
}, 60_000)

test('a generated highland island raises the notch tower where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('notch-tower', `zedernhochland:Kerbturm ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'zedernhochland')
    p = world.terrain.prefabs.find(site => site.design === notchTower)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  const chest = world!.chests.read(p!.chests[0].at)
  expect(chest.count(Item.SilverIngot)).toBe(3)
  expect(chest.count(Item.Sapphire)).toBe(1)
}, 120_000)
