import { expect, test } from 'vitest'
import { PlayerController, bodyClear } from '../src/game/player'
import { prefabDetails } from '../src/render/prefab-details'
import { Block } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { BIOME_TRAILS_GENERATOR_VERSION, cellIndex, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import caravanserai from '../src/world/prefabs/island/definitions/field/landmarks/karawanserei'
import submergedGallery from '../src/world/prefabs/island/definitions/reef/landmarks/versunkene-galerie'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'

const town = (seed = 0) => new Terrain(`urban:Quartier ${seed}~normal`, undefined, 512, 'square', 'urban')
const cityDesigns = islandPrefabCatalog.landmarksFor('urban').filter(design => design.family !== 'town-space')

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
const facing = (p: IslandPrefab) => Math.PI - p.rotation * Math.PI / 2

test('urban seeds generate a mix of actual houses and public buildings while leaving the central streets open', () => {
  const seen = new Set<string>()
  for (let seed = 0; seed < 12; seed++) {
    const terrain = town(seed)
    const city = terrain.prefabs.filter(p => p.design.site === 'urban' && p.design.family !== 'town-space')
    expect(city.length).toBeGreaterThanOrEqual(5)
    expect(city.filter(p => p.design.family === 'town-housing').length).toBeGreaterThanOrEqual(2)
    expect(terrain.prefabAt([.5, 40, .5])).toBeUndefined()
    for (const p of city) {
      seen.add(p.design.id)
      expect(p.configuration.get('Fassade')).toBeTypeOf('string')
      expect(terrain.prefabAt([p.x + .5, p.topY + 3, p.z + .5])).toBeUndefined()
    }
  }
  expect(seen).toEqual(new Set(cityDesigns.map(design => design.id)))
})

test('a seed and lot choose reproducible architectural options and real voxel layouts', () => {
  const design = cityDesigns.find(p => p.id === 'urban-erkerhaus')!
  const make = (seed: number) => new IslandPrefab(design, [-14, 40, -14], seed, prefabPalette('urban', design, 2), () => 38, undefined, 3)
  const signature = (p: IslandPrefab) => [...p.overview()].map(([cell, id]) => `${cell.join(',')}:${id}`).join('/')
  expect(signature(make(19))).toBe(signature(make(19)))
  expect([...make(19).configuration]).toEqual([...make(19).configuration])
  const variants = Array.from({ length: 24 }, (_, index) => make(index + 1))
  expect(new Set(variants.map(p => p.configuration.get('Dach'))).size).toBe(2)
  expect(new Set(variants.map(p => p.configuration.get('Fassade'))).size).toBe(2)
  expect(new Set(variants.map(signature)).size).toBeGreaterThanOrEqual(12)
})

test('a furnished building stamps intact across negative chunk seams and exposes the exact HUD configuration', () => {
  const terrain = town(), second = town()
  const library = terrain.prefabs.find(p => p.design.id === 'urban-bibliothek')!
  expect(library).toBeDefined()
  const features = [...library.overview()]
  expect(features.some(([, id]) => id === Block.Bookcase)).toBe(true)
  const keys = new Set(features.map(([[x, , z]]) => `${chunkOf(x)},${chunkOf(z)}`))
  expect(keys.size).toBeGreaterThan(1)
  const generate = (terrain: Terrain, keys: string[]) => new Map(keys.map(key => {
    const [x, z] = key.split(',').map(Number)
    return [key, terrain.generate(x, z)]
  }))
  const forward = generate(terrain, [...keys]), backward = generate(second, [...keys].reverse())
  expect(forward).toEqual(backward)
  for (const [[x, y, z], block] of features) {
    expect(forward.get(`${chunkOf(x)},${chunkOf(z)}`)?.[columnIndex(localOf(x), y, localOf(z))]).toBe(block)
  }
  const entered = terrain.prefabAt(center(library.world(0, 1, 0)))!
  expect(entered).toBe(library)
  const hud = prefabDetails(entered).join('\n')
  expect(hud).toContain('Stadtbibliothek')
  expect(hud).toContain(String(library.configuration.get('Dach')))
  expect(hud).toContain(`Geschosse ${library.configuration.get('Geschosse')}`)
  expect(hud).toContain('Lesesaal')
})

test.each(cityDesigns.map(design => [design.name, design] as const))('%s has a usable threshold and stairs', (_, design) => {
  for (const rotation of [0, 1, 2, 3]) {
    const p = new IslandPrefab(design, [-14, 40, -14], 19 + rotation, prefabPalette('urban', design, 2), () => 38, undefined, rotation)
    const geometry = new Map([...p.overview()].map(([cell, id]) => [cellIndex(...cell), id]))
    const read = (x: number, y: number, z: number) => geometry.get(cellIndex(x, y, z)) ?? (y <= 38 ? Block.Stone : Block.Air)
    const lower = p.world(0, 1, p.length)
    const upper = p.world(0, 2, p.length)
    const door = doorStates[read(...lower)]
    if (door) {
      expect(door.facing).toBe((2 + rotation) % 4)
      expect(doorStates[read(...upper)]).toMatchObject({ kind: door.kind, upper: true })
      geometry.set(cellIndex(...lower), door.kind.stateId(door.facing, true, false))
      geometry.set(cellIndex(...upper), door.kind.stateId(door.facing, true, true))
    }
    expect(bodyClear(center(lower), read)).toBe(true)
    const storey = Number(p.configuration.get('Geschosshöhe')), floors = Number(p.configuration.get('Geschosse'))
    const flights = floors - Number(p.configuration.get('Dach') !== 'Dachgarten')
    for (let level = 0; level < flights; level++) {
      const x = p.width - ((level + 1) % 2 === 1 ? 2 : 3)
      const start = center(p.world(x, level * storey + 1, -p.length + 1))
      const controller = new PlayerController({ position: start, yaw: facing(p), pitch: 0 }, read)
      expect(bodyClear(start, read)).toBe(true)
      for (let step = 0; step < 120 && controller.pose.position[1] < p.y + (level + 1) * storey + .95; step++) {
        controller.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
      }
      expect(controller.pose.position[1], `rotation ${rotation}, flight ${level + 1}`).toBeGreaterThanOrEqual(p.y + (level + 1) * storey + .95)
    }
  }
})

test('large land and water discoveries appear across several biomes', () => {
  const found = new Set<string>()
  for (const biome of ['mammutwald', 'mediterran', 'alpen', 'winterlande', 'suedsee'] as const) {
    for (let i = 0; i < 48; i++) {
      const terrain = new Terrain(`Lichtung ${i}~normal`, BIOME_TRAILS_GENERATOR_VERSION, 768, 'wild', biome)
      for (const p of terrain.prefabs) if (p.design.landmark && p.design.family !== 'regional') found.add(p.design.id)
    }
  }
  const sites = ['field', 'forest', 'mountain', 'shore', 'shallows', 'reef'] as const
  const rural = sites.flatMap(site => islandPrefabCatalog.landmarksFor(site))
  const alpineInfills = islandPrefabCatalog.regionalFor('alpen').filter(design => Boolean(design.infill))
  const established = new Set([...found].filter(id => !alpineInfills.some(design => design.id === id)))
  expect(established).toEqual(new Set([...rural.map(design => design.id), 'totem-city', 'violet-ring-city',
    'winterlande-aurora-weavery', 'mammutwald-crown-post', 'expedition-star-roof']))
})

test('the caravanserai has a walkable gate and open court with seed-varied wings in different biomes', () => {
  const biomes = ['mediterran', 'steppe', 'winterlande'] as const
  const rooms = new Set<number>()
  const gates = new Set<number>()
  const courts = new Set<string | number | undefined>()
  for (let i = 0; i < 24; i++) {
    const palette = prefabPalette(biomes[i % biomes.length], caravanserai, i)
    const inn = new IslandPrefab(caravanserai, [0, 45, 0], seedHash(`Handelsrast ${i}`), palette, () => 43, undefined, i % 4)
    rooms.add(Number(inn.configuration.get('Kammern')))
    courts.add(inn.configuration.get('Innenhof'))
    const gate = Number(inn.configuration.get('Torachse'))
    expect(Number.isInteger(gate)).toBe(true)
    gates.add(gate)
    const geometry = new Map([...inn.overview()].map(([cell, id]) => [cellIndex(...cell), id]))
    const read = (x: number, y: number, z: number) => geometry.get(cellIndex(x, y, z)) ?? (y <= 43 ? Block.Stone : Block.Air)
    const position = center(inn.world(gate, 1, inn.length + 2))
    const court = center(inn.world(gate, 1, inn.length - 2))
    expect(bodyClear(position, read)).toBe(true)
    const player = new PlayerController({ position, yaw: -inn.rotation * Math.PI / 2, pitch: 0 }, read)
    const distance = () => Math.hypot(player.pose.position[0] - court[0], player.pose.position[2] - court[2])
    for (let tick = 0; tick < 120 && distance() > .25; tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
    }
    expect(distance(), `seed ${i}`).toBeLessThan(.4)
    expect(read(court[0] - .5, court[1] + 7, court[2] - .5)).toBe(Block.Air)
    expect(inn.chests).toHaveLength(2)
    expect([-4, 0, 4].some(z => read(...inn.world(-inn.width, 2, z)) === palette.stone)).toBe(true)
  }
  expect(rooms.size).toBeGreaterThanOrEqual(3)
  expect(gates).toEqual(new Set([-2, 0, 2]))
  expect(courts.size).toBe(3)
})

test('the submerged gallery varies its chambers and leaves a flooded approach to the prism', () => {
  const rooms = new Set<number>()
  const layouts = new Set<string | number | undefined>()
  const palette = prefabPalette('perlenlagune', submergedGallery, 4)
  for (let i = 0; i < 24; i++) {
    const gallery = new IslandPrefab(submergedGallery, [0, 16, 0], seedHash(`Salzgrund ${i}`), palette, () => 14, undefined, i % 4)
    rooms.add(Number(gallery.configuration.get('Seitenkammern')))
    layouts.add(gallery.configuration.get('Galerie'))
    expect(gallery.writtenBlock(gallery.world(0, 1, gallery.length))).toBe(Block.Water)
    expect(gallery.writtenBlock(gallery.world(0, 2, -gallery.length + 2))).toBe(Block.TidePrism)
    expect(gallery.chests).toHaveLength(1)
    expect([...gallery.overview()].some(([, block]) => block === Block.LitTidePrism)).toBe(true)
  }
  expect(rooms).toEqual(new Set([1, 2, 3]))
  expect(layouts.size).toBe(3)
})

test.each(['atoll', 'archipelago'] as const)('a small Urban %s reserves buildable ground for houses before placing squares', shape => {
  for (let seed = 0; seed < 8; seed++) {
    const terrain = new Terrain(`urban:Quartier ${seed}~normal`, undefined, 256, shape, 'urban')
    const houses = terrain.prefabs.filter(p => p.design.family === 'town-housing')
    expect(houses.length).toBeGreaterThanOrEqual(2)
    for (const house of houses) expect(terrain.prefabAt(center(house.world(0, 1, 0)))).toBe(house)
  }
})
