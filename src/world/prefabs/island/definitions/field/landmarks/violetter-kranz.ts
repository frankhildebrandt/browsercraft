import { Block, Item } from '../../../../../block-ids'
import { hashAt } from '../../../../../noise'
import { definePrefab } from '../../../prefab-design'

const towers = ['Niedrig', 'Hoch', 'Zwilling'] as const
const walls = ['Violett', 'Marmor', 'Basalt'] as const
const wards = ['Markt', 'Herberge', 'Bibliothek', 'Brunnen'] as const
const halves = [128, 256, 512] as const

/** About one island in twenty-five attempts this city. The roll does not touch other placements. */
export const VIOLET_CITY_CHANCE = 0.04
export const VIOLET_CITY_TAG = 8801
export const VIOLET_CITY_STAIR = 12

export type VioletCityHalf = typeof halves[number]

export function violetCityAppears(seed: number) {
  return hashAt(0, VIOLET_CITY_TAG, 0, seed) < VIOLET_CITY_CHANCE
}

/**
 * Largest span that still sits south of the harbor on this island.
 * 128 is a 256-block city, 256 is 512, 512 is 1024.
 */
export function violetCityHalfFor(width: number, depth: number, seed: number): VioletCityHalf | undefined {
  const room = Math.floor(depth / 2) + 21 - VIOLET_CITY_STAIR - 8
  const cap = Math.min(Math.floor(room / 2), Math.floor((width - 16) / 2))
  const options = halves.filter(half => half <= cap)
  if (!options.length) return
  return options[Math.floor(hashAt(0, 8803, 0, seed) * options.length)]
}

/** South-gate center. The stair still ends at world z 20, clear of the harbor test. */
export function violetCityAnchor(half: number, depth: number): number {
  const south = 21 - half - VIOLET_CITY_STAIR
  const low = -Math.floor(depth / 2) + 8 + half
  return Math.max(south, low)
}

let chosenHalf: VioletCityHalf = 128

/** Placement and tests choose the span before the city is drawn. */
export function useVioletCityHalf(half: VioletCityHalf) { chosenHalf = half }

export function wallBlock(name: typeof walls[number]) {
  if (name === 'Marmor') return Block.Marble
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.VioletTuff
}

export function citadelHalf(half: number) { return Math.max(18, Math.floor(half / 6)) }

export function lotStep(half: number) { return half >= 256 ? 32 : 16 }

/** First building block beside the citadel, clear of the avenues. */
export function sampleLot(half: number) {
  const citadel = citadelHalf(half)
  return { x: citadel + 8, z: citadel + 8, size: half >= 256 ? 18 : 10 }
}

export default definePrefab({
  id: 'violet-ring-city', name: 'Violetter Kranz', family: 'violet-city', site: 'field',
  landmark: true, trimOffset: 0,
  profile: { width: 128, length: 128, height: 64, groundProbeReach: 16, maxGroundRelief: 24, requiresAccess: true },
}, p => {
  const half = chosenHalf
  const tower = p.appearance('Turm', towers)
  const wallName = p.appearance('Mauer', walls)
  const ward = p.appearance('Viertel', wards)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const wall = wallBlock(wallName)
  const citadel = citadelHalf(half)
  const step = lotStep(half)
  const lot = sampleLot(half)
  const gate = half - 3
  const spire = tower === 'Hoch' ? 56 : 34
  p.box(-half, -4, -half, half - 1, -1, half - 1, Block.BasaltBricks)
  p.box(-half, 0, -half, half - 1, 0, half - 1, Block.VioletTuff)
  p.box(-3, 0, -half + 2, 3, 0, gate, Block.MarbleTiles)
  p.box(-half + 2, 0, -3, half - 2, 0, 3, Block.MarbleTiles)
  const ring = Math.floor(half / 2)
  p.box(-3, 0, ring - 2, half - 4, 0, ring + 2, Block.MarbleTiles)
  p.box(-half, 1, -half, half - 1, 24, half - 1, Block.Air)
  for (let i = 0; i < half * 6; i++) {
    const turn = i / (half * 6) * Math.PI * 2
    const x = Math.round(Math.cos(turn) * (half - 2))
    const z = Math.round(Math.sin(turn) * (half - 2))
    if (Math.abs(x) <= 4 || Math.abs(z) <= 4) continue
    p.box(x, 1, z, x, 7, z, wall)
  }
  for (let x = lot.x; x + lot.size < half - 6; x += step) for (let z = lot.z; z + lot.size < half - 6; z += step) {
    for (const sx of [1, -1]) for (const sz of [1, -1]) placeBlock(p, sx * x, sz * z, lot.size, wall, (x * 3 + z) % 5)
  }
  const rise = tower === 'Niedrig' ? 10 : 14
  p.box(-citadel, 1, -citadel, citadel, rise, citadel, wall)
  p.box(1 - citadel, 1, 1 - citadel, citadel - 1, rise - 1, citadel - 1, Block.Air)
  p.box(-3, 1, citadel, 3, 4, citadel, Block.Air)
  for (const x of [-citadel, citadel]) p.box(x, 3, -4, x, 5, 4, Block.VioletAbbeyWindow)
  p.box(-4, 3, -citadel, 4, 5, -citadel, Block.VioletAbbeyWindow)
  p.box(0, rise, -4, 0, spire, -4, wall)
  p.cell(0, spire + 1, -4, Block.Amethyst)
  if (tower === 'Zwilling') for (const x of [-6, 6]) {
    p.box(x, rise, -4, x, spire - 6, -4, wall)
    p.cell(x, spire - 5, -4, Block.DockBrass)
  }
  for (const x of [-6, 6]) {
    p.box(x, 1, gate, x, 16, gate, wall)
    p.cell(x, 8, gate, Block.VioletAbbeyWindow)
    p.cell(x, 17, gate, Block.DockBrass)
  }
  p.box(-2, 1, citadel + 1, 2, 5, half - 1, Block.Air)
  p.box(-2, 1, -half + 2, 2, 5, -citadel - 1, Block.Air)
  p.box(-half + 4, 1, -2, -citadel - 1, 5, 2, Block.Air)
  p.box(citadel + 1, 1, -2, half - 4, 5, 2, Block.Air)
  p.box(-half + 4, 1, ring - 1, half - 4, 5, ring + 1, Block.Air)
  p.box(-half + 4, 1, -ring - 1, half - 4, 5, -ring + 1, Block.Air)
  furnish(p, lot.x + 2, lot.z + 2, 'Markt', ward)
  furnish(p, -lot.x - 2, lot.z + 2, 'Herberge', ward)
  furnish(p, lot.x + 2, -lot.z - 2, 'Bibliothek', ward)
  furnish(p, -lot.x - 2, -lot.z - 2, 'Brunnen', ward)
  p.cell(1, 2, 4, Block.GlowMoss)
  if (sealed) p.cell(0, 1, gate, Block.OakGate + p.rotation % 2)
  let tread = 0
  for (let z = half - 1; z <= half - 1 + VIOLET_CITY_STAIR; z++) {
    const ground = Math.min(p.ground(-1, z), p.ground(0, z), p.ground(1, z))
    if (ground >= tread - 1) {
      p.access(0, z)
      p.access(1, z)
      break
    }
    for (const x of [-1, 0, 1]) {
      p.post(x, tread, z, wall)
      p.cell(x, tread, z, Block.StoneStairs + (p.rotation + 2) % 4)
      p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
    }
    tread -= 1
  }
  p.treasure(1, 1, 0, [
    { id: Item.Opal, count: half >= 256 ? 3 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 0, Block.FreightCrate)

  p.describe('Grösse', half * 2)
  p.describe('Hofbreite', half * 2)
  p.describe('Hoflänge', half * 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 5)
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

function placeBlock(p: { box: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) => void },
  x: number, z: number, size: number, wall: number, variety: number) {
  const height = 4 + (variety + 5) % 6
  p.box(x, 1, z, x + size - 1, height, z + size - 1, wall)
  p.box(x + 1, height + 1, z + 1, x + 2, height + 1, z + 2, Block.DockBrass)
}

function furnish(p: { cell: (x: number, y: number, z: number, block: number) => void }, x: number, z: number,
  name: typeof wards[number], focus: typeof wards[number]) {
  if (name === 'Markt') p.cell(x, 1, z, Block.FreightCrate)
  if (name === 'Herberge') p.cell(x, 1, z, Block.WoodenSeat)
  if (name === 'Bibliothek') p.cell(x, 1, z, Block.Bookcase)
  if (name === 'Brunnen') p.cell(x, 0, z, Block.Water)
  if (name === focus) p.cell(x, 2, z, Block.PaperLantern)
}
