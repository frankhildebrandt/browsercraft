import { expect, test } from 'vitest'
import { safeStand } from '../src/game/npcs/npc-ground'
import { Block } from '../src/world/block-ids'
import type { ExpeditionDensity } from '../src/world/expedition-density'
import { sameCell } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { WATERLINE } from '../src/world/ocean'
import { PrefabCatalog, islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { appenzellFarms } from '../src/world/prefabs/island/definitions/field/appenzell'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { IslandPrefabs } from '../src/world/prefabs/island/placement'
import { alpineVisit } from './support/alpine-visit'

test('Appenzell farms occupy dry, gentle alpine fields and respect discovery density', () => {
  const catalog = new PrefabCatalog([], [], { alpen: appenzellFarms })
  const place = (surface: (x: number, z: number) => number, density: ExpeditionDensity = 'normal') => {
    const terrain = { biome: 'alpen' as const, discoveryDensity: density, lakes: [], width: 512, depth: 512,
      minX: -256, maxX: 255, minZ: -256, maxZ: 255, surface, waterlineAt: () => WATERLINE,
      forbiddenPrefabGround: () => false, forestCoverage: () => 0 }
    const plan = new IslandPrefabs(terrain, 84, catalog)
    for (const _ of plan.connectTrailInfill(function* () { return true })) { /* Complete late placements. */ }
    return plan.features.filter(p => p.design.family === 'appenzell-farm')
  }
  for (const design of appenzellFarms) {
    expect(islandPrefabCatalog.regionalFor('alpen')).toContain(design)
    expect(islandPrefabCatalog.forSite('field')).not.toContain(design)
    expect(islandPrefabCatalog.landmarksFor('field')).not.toContain(design)
  }
  const meadow = () => WATERLINE + 8
  const farms = place(meadow)
  expect(farms).toHaveLength(appenzellFarms.length)
  expect(new Set(farms.map(p => p.design))).toEqual(new Set(appenzellFarms))
  const dense = place(meadow, 'reich')
  for (const design of appenzellFarms) {
    const copies = dense.filter(farm => farm.design === design)
    expect(copies).toHaveLength(2)
    expect(Math.hypot(copies[1].x - copies[0].x, copies[1].z - copies[0].z)).toBeGreaterThanOrEqual(64)
  }
  expect(place(meadow, 'wild')).toHaveLength(0)
  expect(place(meadow, 'vereinzelt')).toHaveLength(0)
  expect(place(() => WATERLINE)).toHaveLength(0)
  expect(place(() => 180)).toHaveLength(0)
  expect(place(x => WATERLINE + 8 + Math.abs(x))).toHaveLength(0)
})

test.each(appenzellFarms)('$name varies its shape and facade reproducibly', design => {
  const palette = prefabPalette('alpen', design, 0)
  const build = (seed: number) => new IslandPrefab(design, [0, 40, 0], seedHash('Täfer ' + seed), palette, () => 39, undefined, 0)
  const roofs = new Set<string>()
  const materials = new Set<number>()
  for (let seed = 0; seed < 24; seed++) {
    const farm = build(seed)
    const profile = new Map<string, number>()
    for (const [[x, y, z], block] of farm.overview()) {
      const column = x + ',' + z
      profile.set(column, Math.max(y, profile.get(column) ?? -Infinity))
      if (block === Block.OxbloodPanel || block === Block.SagePanel || block === Block.OchrePanel) materials.add(block)
    }
    roofs.add([...profile].sort().map(([column, top]) => column + '=' + top).join('/'))
  }
  expect(roofs.size).toBeGreaterThan(1)
  expect(materials.size).toBeGreaterThan(1)
  expect(build(7).volumes).toEqual(build(7).volumes)
})

test.each(appenzellFarms)('walk from the signed path through the $name and up to its chest', design => {
  const { site, session, point, walk, use, leave } = alpineVisit('alpen:Appenzellerland 3~reich', design.id)
  const terrain = session.world.terrain
  const farms = terrain.prefabs.filter(p => p.design === design)
  expect(farms.length).toBeGreaterThan(1)
  expect(new Set(farms.map(p => p.configuration.get('Deckung'))).size).toBeGreaterThan(1)
  const names = new Set<string>()
  for (const farm of farms) {
    const route = terrain.accessRoutes.find(r => sameCell(r.path.at(-1)!, farm.accessPoints[0].at))
    expect(route?.name).toContain(design.name)
    names.add(route!.name)
    const [x, , z] = farm.world(-3, 0, 17)
    expect(terrain.forestCoverage(x, z, terrain.surface(x, z), Block.Meadow)).toBe(0)
  }
  expect(names.size).toBe(farms.length)
  const workplace = site.workspots.find(w => w.chore === 'hammer')!
  expect(safeStand(session.world.read, workplace.at)).toBe(true)

  walk(point(0, 1, 6))
  walk(point(0, 1, 0))
  walk(point(4, 1, 0))
  walk(point(0, 1, 0))
  walk(point(0, 1, 4))
  walk(point(-9, 1, 4))
  walk(point(-9, 1, 2))
  walk(point(-9, 5, -4))
  walk(point(-2, 5, -4))
  use(-2, 5, -3)
  expect(session.chestView?.slots).toContainEqual({ id: Block.CanvasLinen, count: 3 })
  session.closeChest()
  walk(point(-9, 5, -4))
  walk(point(-9, 1, 4))
  walk(point(0, 1, 4))
  walk(point(0, 1, 6))
  leave()
}, 30000)
