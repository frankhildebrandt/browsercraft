import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { biomes } from '../src/world/biomes'
import { BIOME_TRAILS_GENERATOR_VERSION, SIZE, cellIndex, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { WATERLINE } from '../src/world/ocean'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { expeditionLandmarks } from '../src/world/prefabs/island/definitions/expeditions'
import { outposts } from '../src/world/prefabs/island/definitions/field/outpost/catalog'
import { regionalSites } from '../src/world/prefabs/island/definitions/regional'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { PrefabBuilder } from '../src/world/prefabs/island/prefab-builder'
import type { PrefabDesign } from '../src/world/prefabs/island/prefab-design'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { World } from '../src/world/world'

const { designs } = islandPrefabCatalog

test('every prefab definition is registered in its placement pool', () => {
  const definitions = import.meta.glob<PrefabDesign>([
    '../src/world/prefabs/island/definitions/*/*/*.ts',
    '../src/world/prefabs/island/definitions/expeditions/*.ts',
    '../src/world/prefabs/island/definitions/alpen-expeditionen/*.ts',
    '../src/world/prefabs/island/definitions/fjord/*.ts',
    '../src/world/prefabs/island/definitions/rift/*.ts',
    '../src/world/prefabs/island/definitions/nebelkrone/*.ts',
    '../src/world/prefabs/island/definitions/grauweite/*.ts',
    '../src/world/prefabs/island/definitions/kronenfall/*.ts',
    // These cities and the liner use dedicated placement rules outside the catalogue pools.
    '!../src/world/prefabs/island/definitions/field/landmarks/{totemstadt,violetter-kranz}.ts',
    '!../src/world/prefabs/island/definitions/shallows/landmarks/ozeandampfer.ts',
    '!../src/world/prefabs/island/definitions/field/outpost/catalog.ts',
    '!../src/world/prefabs/island/definitions/**/index.ts',
  ], { import: 'default', eager: true })
  const entries = [...Object.entries(definitions), ...outposts.map(design => [design.id, design] as const)]
  expect(designs).toHaveLength(entries.length)
  expect(new Set(designs)).toEqual(new Set(entries.map(([, design]) => design)))
  for (const [path, design] of entries) {
    const pool = path.includes('/underwater/') ? islandPrefabCatalog.underwater :
      path.includes('/regional/') ? [...regionalSites.values()].flat() :
      path.includes('/field/appenzell/') || path.includes('/alpen-expeditionen/') ? islandPrefabCatalog.regionalFor('alpen') :
      path.includes('/expeditions/') || path.includes('/fjord/') || path.includes('/rift/') || path.includes('/nebelkrone/') || path.includes('/grauweite/') || path.includes('/kronenfall/') ? Object.values(expeditionLandmarks).flat() :
      design.landmark ? islandPrefabCatalog.landmarksFor(design.site) : islandPrefabCatalog.forSite(design.site)
    expect(pool).toContain(design)
  }
})

test('registered designs have unique IDs and names and distinct, reproducible voxel layouts', () => {
  expect(new Set(designs.map(design => design.id)).size).toBe(designs.length)
  expect(new Set(designs.map(design => design.name)).size).toBe(designs.length)
  const signatures = designs.map(design => {
    const palette = prefabPalette('temperate', design, 0)
    const coastalAccess = design.profile.faceWater === 'coast' && design.profile.requiresAccess
    const build = () => coastalAccess
      ? new IslandPrefab(design, [0, 34, 0], 478, palette, (_x, z) => z < 4 ? 33 : 28, undefined, 0)
      : new IslandPrefab(design, [0, 44, 0], 478, palette, () => 42)
    const cells = [...build().overview()]
    expect(cells.length, design.id).toBeGreaterThan(5)
    expect(cells.every(([, id]) => blocks[id] !== undefined), design.id).toBe(true)
    expect([...build().overview()], design.id).toEqual(cells)
    return cells.map(([cell, id]) => cell.join(',') + ':' + id).sort().join('/')
  })
  expect(new Set(signatures).size).toBe(designs.length)
})

test.each([
  ['refuge-3', 'hut-layout'],
  ['rock-window-7', 'outer-gate'],
  ['summit-marker-6', 'cairn-layout'],
  ['bridge-6', 'bridge-profile'],
  ['shore-tower-7', 'tower-profile'],
  ['sunken-sanctuary-1', 'sanctuary-gates'],
])('%s has three different seed-driven layouts at the same size and rotation', (id, feature) => {
  const design = designs.find(entry => entry.id === id)!
  const palette = prefabPalette('temperate', design, 0)
  const build = (seed: number) => new IslandPrefab(design, [-17, 44, 16], seedHash(`Prefab probe ${seed}`), palette, () => 42)
  const signature = (prefab: IslandPrefab) => [...prefab.overview()].map(([cell]) => cell.join(',')).sort().join('/')
  const groups = new Map<string, Map<number, string>>()
  for (let seed = 0; seed < 160; seed++) {
    const prefab = build(seed)
    const key = [prefab.width, prefab.length, prefab.height, prefab.rotation].join('/')
    const styles = groups.get(key) ?? new Map()
    styles.set(prefab.appearance(feature, [0, 1, 2]), signature(prefab))
    groups.set(key, styles)
  }
  expect([...groups.values()].some(styles => new Set(styles.values()).size === 3)).toBe(true)
  expect(signature(build(41))).toBe(signature(build(41)))
})

test('nested prefab placements compose their offsets and turns and use world terrain', () => {
  const palette = prefabPalette('temperate', designs[0], 0)
  const boxes: [Vec3, Vec3, number][] = []
  const root = new PrefabBuilder([-17, 40, 16], 1, palette, (x, z) => 30 + x + z,
    (from, to, block) => boxes.push([from, to, block]))

  root.place(child => {
    child.place(part => {
      expect(part.ground(1, 2)).toBe(-18)
      part.lantern(2, 1, -3)
      part.post(1, 0, 2, part.palette.beam)
    }, [0, 2, 4], {}, 3)
  }, [2, 3, -1], {}, 1)

  expect(boxes).toEqual([
    [[-13, 46, 16], [-13, 46, 16], palette.light],
    [[-18, 27, 15], [-18, 45, 15], palette.beam],
  ])
})

test('some seeds leave the island wild, others mix discoveries and keep the dock approach clear', () => {
  const counts = new Set<number>()
  const seen = new Set<string>()
  for (const biome of Object.keys(biomes) as (keyof typeof biomes)[]) {
    for (let index = 0; index < 16; index++) {
      const terrain = new Terrain('Entdecker ' + index, BIOME_TRAILS_GENERATOR_VERSION, 512, 'wild', biome)
      counts.add(terrain.prefabs.length)
      for (const p of terrain.prefabs) {
        if (!p.fit && !p.design.landmark) seen.add(p.design.family)
        expect(p.minZ > 20 && p.minX <= 16 && p.maxX >= -16).toBe(false)
        expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(p.design.site === 'urban' ? 14 : 36)
      }
    }
  }
  expect(seen).toEqual(new Set(designs.filter(design => !design.landmark).map(design => design.family)))
  expect(counts.has(0)).toBe(true)
  expect(Math.max(...counts)).toBeGreaterThan(5)
}, 30_000)

test('the same prefab crosses a negative chunk border regardless of generation order', () => {
  const first = new Terrain('birkenhain:Feldstudie 0~reich', undefined, 512, 'oval', 'birkenhain')
  const second = new Terrain('birkenhain:Feldstudie 0~reich', undefined, 512, 'oval', 'birkenhain')
  const hut = first.prefabs.find(p => p.design.id === 'woodland-hut-5')!
  expect(hut).toBeDefined()
  const cells = [...hut.overview()]
  const left = chunkOf(hut.minX), right = chunkOf(hut.maxX)
  expect(left).toBeLessThan(right)
  expect(right).toBeLessThan(0)
  const chunks = Array.from(new Set(cells.map(([[x, , z]]) => chunkOf(x) + ',' + chunkOf(z))))
  const collect = (terrain: Terrain, keys: string[]) => new Map(keys.map(key => {
    const [x, z] = key.split(',').map(Number)
    return [key, terrain.generate(x, z)]
  }))
  const forward = collect(first, chunks)
  const backward = collect(second, [...chunks].reverse())
  expect(forward).toEqual(backward)
  for (const [[x, y, z], id] of cells) {
    const data = forward.get(chunkOf(x) + ',' + chunkOf(z))!
    expect(data[columnIndex(localOf(x), y, localOf(z))]).toBe(id)
  }
  const design = hut.design
  const moved = new IslandPrefab(design, [hut.x + 21, hut.y, hut.z + 17], hut.seed, hut.palette, () => hut.y - 2)
  const same = new IslandPrefab(design, [hut.x, hut.y, hut.z], hut.seed, hut.palette, () => hut.y - 2)
  const relativeShape = (p: IslandPrefab) => [...p.overview()].map(([[x, y, z], id]) => [x - p.x, y - p.y, z - p.z, id])
  expect(relativeShape(moved)).not.toEqual(relativeShape(same))
})

test('a mountain lake holds real water at its own level and has a closed bank', () => {
  const world = new World('alpen', 'Lichtung 0', [], undefined, true, undefined, 512, 'wild', 'alpen')
  const [lake] = world.terrain.lakes
  expect(lake.level).toBeGreaterThan(WATERLINE + 40)
  let area = 0
  for (let dz = -lake.reach; dz <= lake.reach; dz++) for (let dx = -lake.reach; dx <= lake.reach; dx++) {
    const x = lake.x + dx, z = lake.z + dz
    if (!lake.covers(x, z)) continue
    area++
    for (const [nx, nz] of [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]]) {
      if (!lake.covers(nx, nz)) expect(world.terrain.surface(nx, nz)).toBeGreaterThanOrEqual(lake.level)
    }
  }
  expect(area).toBeGreaterThan(200)
  const cx = chunkOf(lake.x), cz = chunkOf(lake.z)
  const column = world.request(cx, cz)
  world.acceptData(cx, cz, column.revision, world.terrain.generate(cx, cz))
  expect(world.terrain.sampleSurface(lake.x, lake.z)).toEqual([lake.level, Block.Water])
  expect(world.submerged(lake.x + .5, lake.level + .8, lake.z + .5)).toBe(true)
  expect(world.submerged(lake.x + .5, lake.level + 1.1, lake.z + .5)).toBe(false)

  const outlet = [[lake.x, lake.z], [lake.x - 1, lake.z], [lake.x + 1, lake.z], [lake.x, lake.z - 1],
    [lake.x, lake.z + 1]].find(([x, z]) => world.baseAt(x, world.terrain.surface(x, z) + 1, z) === Block.Water)!
  const [outletX, outletZ] = outlet
  const floor = world.terrain.surface(outletX, outletZ)
  const volume = () => {
    let count = 0
    for (let z = cz * SIZE; z < (cz + 1) * SIZE; z++) for (let x = cx * SIZE; x < (cx + 1) * SIZE; x++) {
      for (let y = 0; y <= lake.level + 1; y++) count += waterStrength(world.voxelAt(x, y, z))
    }
    return count
  }
  const before = volume()
  expect(world.set(outletX, floor, outletZ, Block.Air)).toBe(true)
  expect(world.water.advance(.1)).toBe(true)
  expect(waterStrength(world.voxelAt(outletX, floor, outletZ))).toBeGreaterThan(0)
  expect(volume()).toBe(before)
})

test('prefab edits persist as deltas and can remove and restore a distant light', () => {
  const makeWorld = (deltas: Iterable<number> = []) =>
    new World('alpen', 'Lichtung 2~normal', deltas, undefined, true, undefined, 512, 'wild', 'alpen')
  const world = makeWorld()
  const beacon = world.terrain.prefabs.find(p => p.design.family === 'beacon')!
  expect([beacon.design.id, beacon.x, beacon.y, beacon.z, beacon.rotation]).toEqual(['beacon-1', -146, 31, 60, 1])
  const [cell, block] = [...beacon.overview()].find(([, id]) => blocks[id].light)!
  const [x, , z] = cell
  const index = cellIndex(...cell)
  const lightVisible = (w: World) => [...w.islandLightBlocks()].some(light => cellIndex(...light.cell) === index)
  const load = (w: World) => {
    const cx = chunkOf(x), cz = chunkOf(z)
    const column = w.request(cx, cz)
    w.acceptData(cx, cz, column.revision, w.terrain.generate(cx, cz))
  }
  expect(world.snapshot()).toHaveLength(0)
  expect(lightVisible(world)).toBe(true)
  load(world)
  expect(world.set(...cell, Block.Air)).toBe(true)
  const restored = makeWorld(world.snapshot())
  expect(new Map(restored.constructionBlocks()).get(index)).toBe(Block.Air)
  expect(lightVisible(restored)).toBe(false)
  load(restored)
  expect(restored.baseAt(...cell)).toBe(Block.Air)
  expect(restored.set(...cell, block)).toBe(true)
  expect(restored.snapshot()).toHaveLength(0)
  expect(restored.generatedConstructionAt(index)).toBe(block)
  expect(lightVisible(restored)).toBe(true)
})
