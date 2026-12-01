import { districtLots, hallAt, plazaAt } from '../src/world/prefabs/island/parts/violet-city/district-plan'
import { ringHomes } from '../src/world/prefabs/island/parts/violet-city/ring'
import type { Vec3 } from '../src/world/grid'
import { bedPartner } from '../src/world/bed'
import { expect, test } from 'vitest'
import { GENERATOR_VERSION } from '../src/world/grid'
import { Block, Item } from '../src/world/block-ids'
import { islandLayoutSeed } from '../src/world/expedition-density'
import { seedHash } from '../src/world/noise'
import { citadelHalf, violetCity, violetCityAppears, violetCityHalfFor, wallBlock, type VioletCityHalf } from '../src/world/prefabs/island/definitions/field/landmarks/violetter-kranz'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function build(seed: number, half: VioletCityHalf) {
  const city = violetCity(half)
  return new IslandPrefab(city, [4, 70, 8], seedHash(`Violetter Kranz ${seed}`),
    prefabPalette('steppe', city, seed), () => 36, undefined, 0)
}

test('the violet ring city keeps a street open from the compact landing to its treasury', () => {
  const towers = new Set<string | number | undefined>()
  const walls = new Set<string | number | undefined>()
  const wards = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) {
    const p = build(seed, 64)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const gate = Number(p.configuration.get('TürZ'))
    const citadel = citadelHalf(64)
    towers.add(p.configuration.get('Turm'))
    walls.add(p.configuration.get('Mauer'))
    wards.add(p.configuration.get('Viertel'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.configuration.get('Grösse')).toBe(128)
    expect(at(-64, 0, 0)).toBe(Block.MarbleTiles)
    expect(at(63, 0, 0)).toBe(Block.MarbleTiles)
    for (let z = 2; z <= gate; z += 8) {
      if (z === gate && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z) ?? Block.Air).toBe(Block.Air)
      expect(at(0, 2, z) ?? Block.Air).toBe(Block.Air)
    }
    expect(at(0, 1, citadel + 2) ?? Block.Air).toBe(Block.Air)
    const plaza = plazaAt(64)
    const hall = hallAt(64)
    expect(at(plaza.x, 7, plaza.z)).toBe(Block.Amethyst)
    expect(at(plaza.x + 1, 1, plaza.z)).toBe(Block.Water)
    expect(at(plaza.x + 6, 2, plaza.z)).toBe(Block.Air)
    expect(at(hall.x, 8, hall.z)).toBe(wallBlock(String(p.configuration.get('Mauer')) as 'Violett' | 'Marmor' | 'Basalt'))
    expect(at(hall.x + 2, 3, hall.z + 2)).toBe(Block.Air)
    const stone = wallBlock(String(p.configuration.get('Mauer')) as 'Violett' | 'Marmor' | 'Basalt')
    expect(at(0, -2, 0)).toBe(Block.VioletTuff)
    expect(at(120, 0, 120)).toBeUndefined()
    expect(at(0, -52, 0)).toBeUndefined()
    expect(at(-62, 2, 4)).toBe(stone)
    expect(p.topY - p.y).toBeGreaterThan(50)
    expect(p.topY - p.y).toBeLessThan(75)
    expect(p.chests).toHaveLength(5)
    expect(p.accessPoints).toHaveLength(0)
    expect(p.configuration.get('Ringhäuser')).toBeGreaterThanOrEqual(10)
    expect(at(0, -1, Number(p.configuration.get('Nord-Süd-Spanne')) / 2 + 2)).toBeUndefined()
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Opal }))
  }
  expect(towers.size).toBe(3)
  expect(walls.size).toBe(3)
  expect(wards.size).toBe(4)
  expect(seals.size).toBe(2)
})

test('larger islands host 256- and 512-block cities with irregular, accessible plots', () => {
  for (const half of [128, 256] as const) {
    const p = build(3, half)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const hall = hallAt(half)
    const plaza = plazaAt(half)
    const wall = wallBlock(String(p.configuration.get('Mauer')) as 'Violett' | 'Marmor' | 'Basalt')
    expect(p.configuration.get('Grösse')).toBe(half * 2)
    expect(at(-half, 0, 0)).toBe(Block.MarbleTiles)
    expect(at(half - 1, 0, 0)).toBe(Block.MarbleTiles)
    expect(at(0, 1, citadelHalf(half) + 4) ?? Block.Air).toBe(Block.Air)
    expect(at(hall.x, 8, hall.z)).toBe(wall)
    expect(at(hall.x + hall.width, 8, hall.z + 4)).toBe(wall)
    expect(at(plaza.x + 1, 1, plaza.z)).toBe(Block.Water)
    expect(at(plaza.x, 3, plaza.z)).toBe(Block.Marble)
    const depth = Number(p.configuration.get('Nord-Süd-Spanne')) / 2
    const lots = districtLots(p, half, depth, citadelHalf(half))
    expect(lots.length).toBeGreaterThan(4)
    expect(lots.some(a => lots.every(b => b.x !== -a.x - a.size || b.z !== a.z))).toBe(true)
    for (const { x, z, size, turn, kind } of lots) {
      const mid = Math.floor(size / 2)
      const dx = x + [mid, size, size - mid, 0][turn], dz = z + [0, mid, size, size - mid][turn]
      expect(at(dx, 1, dz) ?? Block.Air).toBe(Block.Air)
      expect(at(dx, 2, dz) ?? Block.Air).toBe(Block.Air)
      if (kind === 'Turm') {
        expect(at(x, 3, z) ?? Block.Air).toBe(Block.Air)
        expect(at(x + mid, 6, z + mid)).toBe(Block.MarbleTiles)
      }
    }
  }
})

test('the city span follows the island and stays rare', () => {
  expect(violetCityHalfFor(256, 256, 1)).toBeUndefined()
  expect(violetCityHalfFor(512, 512, 1)).toBe(64)
  const onAThousand = new Set<number>()
  const onTwoThousand = new Set<number>()
  for (let seed = 0; seed < 30; seed++) {
    const medium = violetCityHalfFor(1024, 1024, seed)
    const large = violetCityHalfFor(2048, 2048, seed)
    if (medium) onAThousand.add(medium)
    if (large) onTwoThousand.add(large)
  }
  expect(onAThousand.has(128)).toBe(true)
  expect(onTwoThousand.has(256)).toBe(true)
  expect([...onAThousand].every(half => half <= 128)).toBe(true)
  let hits = 0
  for (let n = 0; n < 500; n++) {
    const layout = islandLayoutSeed(`steppe:Violetter Kranz ${n}~reich`, GENERATOR_VERSION)
    if (violetCityAppears(seedHash(layout))) hits++
  }
  expect(hits).toBeGreaterThan(8)
  expect(hits).toBeLessThan(40)
})

test('the curtain has masonry at every bearing on both round and oval city rims', () => {
  const checked = new Set<number>()
  for (let seed = 0; seed < 24 && checked.size < 3; seed++) {
    const city = build(seed, 128)
    const depth = Number(city.configuration.get('Nord-Süd-Spanne')) / 2
    if (checked.has(depth)) continue
    checked.add(depth)
    for (let bearing = 0; bearing < 360; bearing++) {
      const angle = bearing * Math.PI / 180
      const closed = [1, 2, 3, 4].some(inset => {
        const x = Math.round((128 - inset) * Math.cos(angle)), z = Math.round((depth - inset) * Math.sin(angle))
        const stone = city.writtenBlock(city.world(x, 3, z))
        return stone !== undefined && stone !== Block.Air
      })
      expect(closed, `Wall gap at ${bearing}° on the ${depth * 2}-block axis`).toBe(true)
    }
  }
  expect(checked.size).toBe(3)
})

test('ring doors lead to a home, shop, bakery or chart room with usable fittings', () => {
  const city = build(3, 128)
  const depth = Number(city.configuration.get('Nord-Süd-Spanne')) / 2
  const homes = ringHomes(city, 128, 0)
  expect(new Set(homes.map(h => h.use)).size).toBe(4)
  for (const { mid, use } of homes) {
    const at = (offset: number, y: number, inset: number) => {
      const x = mid + offset
      const back = Math.floor((depth - 3) * Math.sqrt(1 - (x / 125) ** 2))
      return city.writtenBlock(city.world(x, y, back - 11 + inset))
    }
    expect(at(0, 2, 0)).toBe(Block.Air)
    expect(at(4, 4, 6)).toBe(Block.HangingLantern)
    if (use === 'Wohnstube') {
      expect(at(-3, 1, 5)).toBe(Block.Bed)
      expect(at(-3, 1, 6)).toBe(Block.Bed + 4)
    } else if (use === 'Laden') expect(at(-3, 2, 5)).toBe(Block.PotionBottles)
    else if (use === 'Backstube') expect(at(3, 2, 5)).toBe(Block.WindgrainLoaf)
    else expect(at(-3, 1, 5)).toBe(Block.ChartPlinth)
  }
})

test('every visible bed half in a rotated city has its matching neighbour', () => {
  const design = violetCity(128)
  const city = new IslandPrefab(design, [0, 80, 0], 3, prefabPalette('steppe', design, 3), () => 36, undefined, 1)
  const { volumes } = city.landmarkData()
  let halves = 0
  for (let i = 0; i < volumes.length; i += 7) {
    const cell: Vec3 = [volumes[i], volumes[i + 1], volumes[i + 2]]
    const state = volumes[i + 6]
    const partner = bedPartner(cell, state)
    if (!partner || city.writtenBlock(cell) !== state) continue
    expect(city.writtenBlock(partner.cell)).toBe(partner.block)
    halves++
  }
  expect(halves).toBeGreaterThan(8)
})

test.each([64, 128, 256] as const)('the palace at radius %i has a throne, accessible arcade and set table', half => {
  const palace = build(3, half)
  const at = (x: number, y: number, z: number) => palace.writtenBlock(palace.world(x, y, z))
  const radius = citadelHalf(half)
  const arcade = Math.floor(radius * .42)
  const table = Math.floor((arcade + radius) / 2)
  expect(at(0, 4, 4 - radius)).toBe(Block.RoyalBrocade)
  expect(at(0, 9, 3 - radius)).toBe(Block.LeyLight)
  expect(at(arcade, 2, 7 - radius)).toBe(Block.Air)
  expect(at(table + 1, 2, 9 - radius)).toBe(Block.PlaceSetting)
  expect(at(table + 2, 4, 0)).toBe(Block.HangingLantern)
})

test('city ladders have backing along the entire climb and the landing spires house the watch', () => {
  const city = build(3, 128)
  const { volumes } = city.landmarkData()
  const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]]
  let ladders = 0
  for (let i = 0; i < volumes.length; i += 7) {
    const direction = volumes[i + 6] - Block.OakLadder
    if (direction < 0 || direction > 3) continue
    const [dx, dz] = directions[direction]
    const [x, low, z, , high] = volumes.subarray(i, i + 6)
    for (let y = low; y <= high; y++) {
      expect(city.writtenBlock([x, y, z])).toBe(Block.OakLadder + direction)
      expect(city.writtenBlock([x + dx, y, z + dz])).toBeDefined()
      expect(city.writtenBlock([x + dx, y, z + dz])).not.toBe(Block.Air)
    }
    ladders++
  }
  expect(ladders).toBeGreaterThan(0)
  const landing = Number(city.configuration.get('TürZ'))
  for (const x of [-13, 13]) {
    expect(city.writtenBlock(city.world(x, 5, landing))).toBe(Block.HangingLantern)
    expect(city.writtenBlock(city.world(x, 2, landing + 2))).toBe(Block.ChartPlinth)
    for (let z = landing - 7; z <= landing; z++) expect(city.writtenBlock(city.world(x, 2, z))).toBe(Block.Air)
  }
})
