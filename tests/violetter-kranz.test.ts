import { expect, test } from 'vitest'
import { GENERATOR_VERSION } from '../src/world/grid'
import { Block, Item } from '../src/world/block-ids'
import { islandLayoutSeed } from '../src/world/expedition-density'
import { seedHash } from '../src/world/noise'
import city, { citadelHalf, facadeGlassAt, hallAt, plazaAt, sampleLot, useVioletCityHalf, violetCityAppears, violetCityHalfFor, wallBlock, type VioletCityHalf } from '../src/world/prefabs/island/definitions/field/landmarks/violetter-kranz'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function build(seed: number, half: VioletCityHalf) {
  useVioletCityHalf(half)
  return new IslandPrefab(city, [4, 70, 8], seedHash(`Violetter Kranz ${seed}`),
    prefabPalette('steppe', city, seed), () => 70, undefined, 0)
}

test('the violet ring city keeps a street open across at least 256 blocks', () => {
  const towers = new Set<string | number | undefined>()
  const walls = new Set<string | number | undefined>()
  const wards = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) {
    const p = build(seed, 128)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const gate = Number(p.configuration.get('TürZ'))
    const citadel = citadelHalf(128)
    towers.add(p.configuration.get('Turm'))
    walls.add(p.configuration.get('Mauer'))
    wards.add(p.configuration.get('Viertel'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.configuration.get('Grösse')).toBe(256)
    expect(at(-128, 0, 0)).toBe(Block.MarbleTiles)
    expect(at(127, 0, 0)).toBe(Block.MarbleTiles)
    for (let z = 2; z <= gate; z += 8) {
      if (z === gate && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 1, citadel + 2)).toBe(Block.Air)
    const plaza = plazaAt(128)
    const hall = hallAt(128)
    expect(at(plaza.x, 1, plaza.z)).toBe(Block.Air)
    expect(at(plaza.x, 0, plaza.z)).toBe(Block.Water)
    expect(at(plaza.x + 6, 2, plaza.z)).toBe(Block.Air)
    expect(at(hall.x, 8, hall.z)).toBe(wallBlock(String(p.configuration.get('Mauer')) as 'Violett' | 'Marmor' | 'Basalt'))
    expect(at(hall.x + 2, 3, hall.z + 2)).toBe(Block.Air)
    const stone = wallBlock(String(p.configuration.get('Mauer')) as 'Violett' | 'Marmor' | 'Basalt')
    expect(at(-40, 7, 125)).toBe(stone)
    expect(at(-100, 18, 124)).toBe(stone)
    expect(at(-98, 21, 124)).toBe(Block.DockBrass)
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Opal }))
    const lot = sampleLot(128)
    const [gx, gz] = facadeGlassAt(lot.x, lot.z, lot.size)
    expect(at(lot.x, 11, lot.z)).toBe(Block.Marble)
    expect(at(lot.x + 1, 3, lot.z + 1)).toBe(Block.Air)
    expect(at(gx, 8, gz)).toBe(Block.VioletAbbeyWindow)
    expect(at(gx, 3, gz)).toBe(Block.VioletAbbeyWindow)
    const cx = lot.x + Math.floor(lot.size / 2)
    const cz = lot.z + Math.floor(lot.size / 2)
    let slate = false
    for (let y = 12; y <= 40; y++) if (at(cx, y, cz) === Block.BlueSlate) slate = true
    expect(slate).toBe(true)
  }
  expect(towers.size).toBe(3)
  expect(walls.size).toBe(3)
  expect(wards.size).toBe(4)
  expect(seals.size).toBe(2)
})

test('larger islands can raise the violet city to 512 and 1024 blocks', () => {
  for (const half of [256, 512] as const) {
    const p = build(3, half)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const hall = hallAt(half)
    const plaza = plazaAt(half)
    const wall = wallBlock(String(p.configuration.get('Mauer')) as 'Violett' | 'Marmor' | 'Basalt')
    expect(p.configuration.get('Grösse')).toBe(half * 2)
    expect(at(-half, 0, 0)).toBe(Block.MarbleTiles)
    expect(at(half - 1, 0, 0)).toBe(Block.MarbleTiles)
    expect(at(0, 1, citadelHalf(half) + 4)).toBe(Block.Air)
    expect(at(hall.x, 8, hall.z)).toBe(wall)
    expect(at(hall.x + hall.width, 8, hall.z + 4)).toBe(wall)
    expect(at(plaza.x, 0, plaza.z)).toBe(Block.Water)
    expect(at(plaza.x, 3, plaza.z)).toBe(Block.Air)
    const lot = sampleLot(half)
    const [gx, gz] = facadeGlassAt(lot.x, lot.z, lot.size)
    expect(at(lot.x, 11, lot.z)).toBe(Block.Marble)
    expect(at(gx, 9, gz)).toBe(Block.VioletAbbeyWindow)
    const cx = lot.x + Math.floor(lot.size / 2)
    const cz = lot.z + Math.floor(lot.size / 2)
    let slate = false
    for (let y = 16; y <= 48; y++) if (at(cx, y, cz) === Block.BlueSlate) slate = true
    expect(slate).toBe(true)
  }
})

test('the city span follows the island and stays rare', () => {
  expect(violetCityHalfFor(256, 256, 1)).toBeUndefined()
  expect(violetCityHalfFor(512, 512, 1)).toBe(128)
  const onAThousand = new Set<number>()
  const onTwoThousand = new Set<number>()
  for (let seed = 0; seed < 30; seed++) {
    const medium = violetCityHalfFor(1024, 1024, seed)
    const large = violetCityHalfFor(2048, 2048, seed)
    if (medium) onAThousand.add(medium)
    if (large) onTwoThousand.add(large)
  }
  expect(onAThousand.has(256)).toBe(true)
  expect(onTwoThousand.has(512)).toBe(true)
  expect([...onAThousand].every(half => half <= 256)).toBe(true)
  let hits = 0
  for (let n = 0; n < 500; n++) {
    const layout = islandLayoutSeed(`steppe:Violetter Kranz ${n}~reich`, GENERATOR_VERSION)
    if (violetCityAppears(seedHash(layout))) hits++
  }
  expect(hits).toBeGreaterThan(8)
  expect(hits).toBeLessThan(40)
})
