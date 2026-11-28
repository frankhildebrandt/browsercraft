import { Block, Item } from '../../../../../block-ids'
import { hashAt } from '../../../../../noise'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'

import { violetBuilding, buildingKinds, type BuildingKind } from '../../../parts/violet-city/district-buildings'
import { placeHall, placePlaza } from '../../../parts/violet-city/civic'
import { skyIsland } from '../../../parts/violet-city/sky-island'
import { violetCitadel, landingTowers } from '../../../parts/violet-city/spires'
import { inhabitedRing } from '../../../parts/violet-city/ring'
import { leyShrine } from '../../../parts/violet-city/ley-gate'
import { arcaneWards } from '../../../parts/violet-city/wards'
import { promenade, fountain } from '../../../parts/violet-city/promenade'

const towers = ['Niedrig', 'Hoch', 'Zwilling'] as const
const walls = ['Violett', 'Marmor', 'Basalt'] as const
const wards = ['Markt', 'Herberge', 'Bibliothek', 'Brunnen'] as const
const halves = [128, 256, 512] as const

/** About one island in twenty-five attempts this city. The roll does not touch other placements. */
export const VIOLET_CITY_CHANCE = 0.04
export const VIOLET_CITY_TAG = 8801
const southRim = 9

export type VioletCityHalf = typeof halves[number]

export function violetCityAppears(seed: number) {
  return hashAt(0, VIOLET_CITY_TAG, 0, seed) < VIOLET_CITY_CHANCE
}

/**
 * Largest span that still sits south of the harbor on this island.
 * 128 is a 256-block city, 256 is 512, 512 is 1024.
 */
export function violetCityHalfFor(width: number, depth: number, seed: number): VioletCityHalf | undefined {
  const room = Math.floor(depth / 2) + southRim - 8
  const cap = Math.min(Math.floor(room / 2), Math.floor((width - 16) / 2))
  const options = halves.filter(half => half <= cap)
  if (!options.length) return
  return options[Math.floor(hashAt(0, 8803, 0, seed) * options.length)]
}

/** Keep the southern rim clear of the harbor and the northern rim inside the island. */
export function violetCityAnchor(half: number, depth: number): number {
  const south = southRim - half
  const low = -Math.floor(depth / 2) + 8 + half
  return Math.max(south, low)
}

export function wallBlock(name: typeof walls[number]) {
  if (name === 'Marmor') return Block.Marble
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.VioletTuff
}

export function citadelHalf(half: number) { return Math.round(21 * Math.sqrt(half / 128)) }

export function lotStep(half: number) {
  if (half >= 512) return 40
  if (half >= 256) return 30
  return 22
}

export { buildingKinds, type BuildingKind } from '../../../parts/violet-city/district-buildings'
export type StreetFace = 'north' | 'south' | 'west' | 'east'

export function buildingKind(x: number, z: number, step: number): BuildingKind {
  const column = Math.floor(Math.abs(x) / step)
  const row = Math.floor(Math.abs(z) / step)
  return buildingKinds[(column + row * 2) % buildingKinds.length]
}

/** Pack building fronts into the runs between the citadel, the ring road and the wall. */
export function streetSlots(half: number) {
  const citadel = citadelHalf(half)
  const ring = Math.floor(half / 2)
  return [...packRun(citadel + 6, ring - 4), ...packRun(ring + 4, half - 8)]
}

/** First building beside the citadel. Both axes use the same slots, so this lot is square. */
export function sampleLot(half: number) {
  const first = streetSlots(half)[0]
  return { x: first.at, z: first.at, size: first.size }
}

function packRun(from: number, to: number) {
  const gap = 4
  const room = to - from
  if (room < 16) return [] as { at: number; size: number }[]
  let count = Math.max(1, Math.floor((room + gap) / 28))
  while (count > 1 && Math.floor((room - gap * (count - 1)) / count) < 16) count -= 1
  let size = Math.floor((room - gap * (count - 1)) / count)
  if (count === 1 && size > 36 && room >= 36) {
    count = 2
    size = Math.floor((room - gap) / 2)
  }
  const extra = room - (size * count + gap * (count - 1))
  const slots: { at: number; size: number }[] = []
  let cursor = from
  for (let i = 0; i < count; i++) {
    const width = size + (i < extra ? 1 : 0)
    slots.push({ at: cursor, size: width })
    cursor += width + gap
  }
  return slots
}

/** Door faces the citadel. Canonical drawings put that door on local z = 0. */
export function faceOf(x: number, z: number, size: number): StreetFace {
  const cx = x + size / 2
  const cz = z + size / 2
  if (Math.abs(cx) >= Math.abs(cz)) return cx > 0 ? 'west' : 'east'
  return cz > 0 ? 'north' : 'south'
}

/** A violet window on the street face, two blocks clear of the door. */
export function facadeGlassAt(x: number, z: number, size: number): [number, number] {
  return worldXZ(faceOf(x, z, size), x, z, size, 3, 0)
}

/** Open square west of the citadel, off both avenues. */
export function plazaAt(half: number) {
  const citadel = citadelHalf(half)
  const span = Math.max(11, Math.floor(half / 12))
  return { x: -(citadel + span + 14), z: citadel + span + 14, span }
}

/** Large hall north of the citadel, clear of the east-west avenue. */
export function hallAt(half: number) {
  const citadel = citadelHalf(half)
  const width = half >= 512 ? 44 : half >= 256 ? 34 : 26
  const depth = half >= 512 ? 30 : half >= 256 ? 24 : 18
  const height = half >= 256 ? 18 : 15
  return { x: citadel + 12, z: -(citadel + depth + 16), width, depth, height }
}

export const violetCity = (half: VioletCityHalf) => definePrefab({
  lore: { stories: [
    'Die Kinder hielten den violetten Kranz für Schmuck einer Riesin. Als sie nach einem Sturm die losen Stücke ordneten, merkten sie, wie der Schatten den Wechsel der Jahreszeiten anzeigte.',
  ] },
  id: 'violet-ring-city', name: 'Violetter Kranz', family: 'violet-city', site: 'field',
  residents: ['grocer', 'curio', 'innkeeper'],
  landmark: true, fixedSite: true, trimOffset: 0,
  profile: { width: half, length: half, height: 64, groundProbeReach: 16, maxGroundRelief: 24 },
}, p => {
  const tower = p.appearance('Turm', towers)
  const wallName = p.appearance('Mauer', walls)
  const ward = p.appearance('Viertel', wards)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const wall = wallBlock(wallName)
  const citadel = citadelHalf(half)
  const step = lotStep(half)
  const lot = sampleLot(half)
  const plaza = plazaAt(half)
  const hall = hallAt(half)
  const ratio = p.appearance('Stadtform', ['Rund', 'Leicht oval', 'Oval'])
  const depth = Math.round(half * (ratio === 'Rund' ? 1 : ratio === 'Oval' ? .85 : .93))
  const gate = depth - 32
  p.describe('Grösse', half * 2)
  p.describe('Nord-Süd-Spanne', depth * 2)
  skyIsland(p, half, depth)
  const ringHouses = inhabitedRing(p, half, depth, wall)
  const ring = Math.floor(half / 2)
  for (const side of [-1, 1]) {
    p.box(side * 4, 0, 15 - depth, side * 4, 0, depth - 15, Block.BasinMosaic)
    p.box(-half + 3, 0, side * 4, half - 3, 0, side * 4, Block.BasinMosaic)
  }
  let buildings = 0
  const slots = streetSlots(half)
  for (const column of slots) for (const row of slots) {
    const size = Math.min(column.size, row.size)
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const ox = sx > 0 ? column.at : -column.at - size
      const oz = sz > 0 ? row.at : -row.at - size
      if (!insideEllipse(ox, oz, size, half - 19, depth - 19)) continue
      if (blocksRoad(ox, oz, size, ring)) continue
      if (overlaps(ox, oz, size, size, plaza.x - plaza.span, plaza.z - plaza.span, plaza.span * 2, plaza.span * 2)) continue
      if (overlaps(ox, oz, size, size, hall.x, hall.z, hall.width, hall.depth)) continue
      const template = buildingKind(ox, oz, step)
      const kind = (ox === lot.x && oz === lot.z) || p.roll(8960, ox, oz) < .28
        ? template : buildingKinds[Math.floor(p.roll(8961, ox, oz) * buildingKinds.length)]
      violetBuilding(painter(p, ox, oz, size, faceOf(ox, oz, size)), { size, kind, variant: Math.abs(ox * 3 + oz * 5) % 3 })
      buildings++
    }
  }
  placeHall(p, hall.x, hall.z, hall.width, hall.depth, hall.height, wall)
  const counter = hall.x + 3
  const aisle = hall.z + Math.floor(hall.depth / 2)
  p.workspot('stock', counter - 1, aisle, [counter, aisle], 1)
  p.workspot('sweep', counter + 1, aisle, [counter, aisle], 1)
  const desk = -Math.floor(citadel * .42) - 3
  p.workspot('study', desk + 1, 9 - citadel, [desk, 9 - citadel], 1)
  placePlaza(p, plaza.x, plaza.z, plaza.span, wall)
  violetCitadel(p, citadel, tower)
  landingTowers(p, gate + 12)
  for (const x of [-6, 6]) {
    p.box(x, 1, gate, x, 16, gate, wall)
    p.cell(x, 8, gate, Block.VioletAbbeyWindow)
    p.cell(x, 17, gate, Block.DockBrass)
  }
  furnish(p, lot.x + 2, lot.z + 2, 'Markt', ward)
  furnish(p, -lot.x - 2, lot.z + 2, 'Herberge', ward)
  furnish(p, lot.x + 2, -lot.z - 2, 'Bibliothek', ward)
  furnish(p, -lot.x - 2, -lot.z - 2, 'Brunnen', ward)
  p.cell(1, 2, 4, Block.GlowMoss)
  if (sealed) p.cell(0, 1, gate, Block.OakGate + p.rotation % 2)
  leyShrine(p)
  p.treasure(1, 1, 0, [
    { id: Item.Opal, count: half >= 256 ? 3 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(2, 2, -1, Block.LeyLight)
  p.cell(2, 1, -1, Block.ChartPlinth)

  promenade(p, gate + 6, citadel, ward)
  p.treasure(hall.x + 3, 1, hall.z + 4, [{ id: Item.Opal, count: 1 }])
  fountain(p, plaza.x, plaza.z)
  arcaneWards(p, half, citadel)
  p.describe('Ringhäuser', ringHouses)
  p.describe('Hofbreite', half * 2)
  p.describe('Hoflänge', depth * 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Stadthäuser', buildings)
  p.describe('Räume', buildings + ringHouses + 4)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', gate)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 2)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
})

function worldXZ(face: StreetFace, x: number, z: number, size: number, lx: number, lz: number): [number, number] {
  switch (face) {
    case 'north': return [x + lx, z + lz]
    case 'south': return [x + lx, z + size - lz]
    case 'west': return [x + lz, z + lx]
    default: return [x + size - lz, z + lx]
  }
}

function painter(p: IslandPrefab, x: number, z: number, size: number, face: StreetFace) {
  const map = (lx: number, lz: number) => worldXZ(face, x, z, size, lx, lz)
  const facing = { north: 0, south: 2, west: 3, east: 1 }[face]
  return {
    ladder: Block.OakLadder + (facing + p.rotation) % 4,
    rearBed(lx: number, y: number, lz: number) {
      const [bx, bz] = map(lx, lz)
      p.bed(bx, y, bz, facing)
    },
    box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) {
      const [ax, az] = map(x0, z0)
      const [bx, bz] = map(x1, z1)
      p.box(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), block)
    },
    cell(lx: number, y: number, lz: number, block: number) {
      const [wx, wz] = map(lx, lz)
      p.cell(wx, y, wz, block)
    },
  }
}

function insideEllipse(x: number, z: number, size: number, rx: number, rz: number) {
  return [[x, z], [x + size, z], [x, z + size], [x + size, z + size]].every(([cx, cz]) => (cx / rx) ** 2 + (cz / rz) ** 2 <= 1)
}

function blocksRoad(x: number, z: number, size: number, ring: number) {
  const hit = (a: number, low: number, high: number) => a < high && a + size > low
  return hit(x, -4, 5) || hit(z, -4, 5) || hit(z, ring - 3, ring + 4) || hit(z, -ring - 3, -ring + 4)
}

function overlaps(x: number, z: number, width: number, depth: number, ox: number, oz: number, ow: number, od: number) {
  return x < ox + ow && x + width > ox && z < oz + od && z + depth > oz
}

function furnish(p: { cell: (x: number, y: number, z: number, block: number) => void }, x: number, z: number,
  name: typeof wards[number], focus: typeof wards[number]) {
  if (name === 'Markt') p.cell(x, 1, z, Block.FreightCrate)
  if (name === 'Herberge') p.cell(x, 1, z, Block.WoodenSeat)
  if (name === 'Bibliothek') p.cell(x, 1, z, Block.Bookcase)
  if (name === 'Brunnen') p.cell(x, 0, z, Block.Water)
  if (name === focus && name === 'Markt') p.cell(x, 2, z, Block.PotionBottles)
}
