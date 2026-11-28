import { Block, Item } from '../../../../../block-ids'
import { hashAt } from '../../../../../noise'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'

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

export const buildingKinds = ['Haus', 'Halle', 'Turm', 'Kapelle', 'Speicher'] as const
export type BuildingKind = typeof buildingKinds[number]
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
      placeDistrict(p, ox, oz, size, kind)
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

type Box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) => void
type Draw = { box: Box; cell: (x: number, y: number, z: number, block: number) => void }

function worldXZ(face: StreetFace, x: number, z: number, size: number, lx: number, lz: number): [number, number] {
  switch (face) {
    case 'north': return [x + lx, z + lz]
    case 'south': return [x + lx, z + size - lz]
    case 'west': return [x + lz, z + lx]
    default: return [x + size - lz, z + lx]
  }
}

function painter(p: Draw, x: number, z: number, size: number, face: StreetFace): Draw {
  const map = (lx: number, lz: number) => worldXZ(face, x, z, size, lx, lz)
  return {
    box(x0, y0, z0, x1, y1, z1, block) {
      const [ax, az] = map(x0, z0)
      const [bx, bz] = map(x1, z1)
      p.box(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), block)
    },
    cell(lx, y, lz, block) {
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

function placeDistrict(p: IslandPrefab, x: number, z: number, size: number, kind: BuildingKind) {
  const face = faceOf(x, z, size)
  const local = painter(p, x, z, size, face)
  const variant = Math.abs(x * 3 + z * 5) % 3
  const backFacing = { north: 0, south: 2, west: 3, east: 1 }[face]
  const ladder = Block.OakLadder + (backFacing + p.rotation) % 4
  if (kind === 'Turm') {
    placeTower(local, size, ladder)
    return
  }
  if (kind === 'Kapelle') {
    placeChapel(local, size)
    return
  }
  const stories = kind === 'Halle' ? 3 : kind === 'Speicher' ? 3 : size >= 28 || variant === 0 ? 3 : 2
  const wallTop = stories * 6
  const rise = Math.min(16, Math.floor((size - 1) / 2))
  const stone = kind === 'Speicher' ? Block.CutStone : Block.Marble
  shell(local, size, wallTop, stone)
  const mid = Math.floor(size / 2)
  local.box(mid - 1, 1, 0, mid + 1, 5, 0, Block.Air)
  local.box(mid - 2, 6, -1, mid + 2, 6, 0, Block.MageRoofTile)
  windows(local, size, wallTop)
  belts(local, size, wallTop)
  for (const level of [6, 12]) {
    if (level >= wallTop) continue
    local.box(1, level, 1, size - 1, level, size - 1, Block.MarbleTiles)
    local.box(mid, level - 5, size, mid, level + 1, size, Block.CedarBoards)
    local.box(mid, level - 5, size - 1, mid, level + 1, size - 1, ladder)
  }
  local.box(3, 7, -1, size - 3, 7, 0, Block.MarbleTiles)
  local.box(3, 8, -1, size - 3, 8, -1, Block.IronFence)
  gable(local, 0, 0, size, size, wallTop + 1, Block.MageRoofTile, rise)
  dormer(local, mid, wallTop)
  local.box(size - 4, wallTop, size - 4, size - 2, wallTop + rise + 4, size - 2, Block.Marble)
  local.box(size - 4, wallTop + rise + 5, size - 4, size - 2, wallTop + rise + 5, size - 2, Block.DockBrass)
  if (kind !== 'Speicher' || variant !== 2) cornerTurret(local, size - 3, 2, wallTop)
  if (kind === 'Halle') cornerTurret(local, 2, 2, wallTop)
  for (let y = 1; y < wallTop; y += 6) {
    for (const side of [2, size - 2]) {
      const wall = side === 2 ? 0 : size
      local.box(Math.min(side, wall), y + 4, mid, Math.max(side, wall), y + 4, mid, Block.DockBrass)
      local.cell(side, y + 3, mid, Block.HangingLantern)
      local.box(side, y, mid + 2, side, y + 2, mid + 4, Block.Bookcase)
      local.cell(side, y + 3, mid + 3, Block.PotionBottles)
    }
    if (kind === 'Haus') {
      const [bx, bz] = worldXZ(face, x, z, size, 3, size - 4)
      p.bed(bx, y, bz, backFacing)
      local.cell(5, y, size - 3, Block.Bookcase)
    } else if (kind === 'Speicher') {
      local.box(2, y, size - 5, 4, y + 1, size - 3, Block.FreightCrate)
    } else {
      local.box(3, y, mid + 2, mid, y, mid + 2, Block.OakParquet)
      local.box(3, y, size - 3, mid, y + 1, size - 3, Block.Bookcase)
    }
  }
  local.cell(mid, 1, 4, Block.UpholsteredBench)
  local.cell(mid + 2, 1, 4, Block.DiningTable)
  local.cell(mid - 3, 4, 0, Block.QuartzLantern)
  local.cell(mid + 3, 4, 0, Block.QuartzLantern)
}

function placeTower(p: Draw, size: number, ladder: number) {
  const shaft = size >= 30 ? 34 : size >= 22 ? 30 : 26
  const inset = Math.max(2, Math.floor(size / 6))
  shell(p, size, 12, Block.Marble)
  p.box(inset, 1, inset, size - inset, shaft, size - inset, Block.Marble)
  p.box(inset + 1, 2, inset + 1, size - inset - 1, shaft - 1, size - inset - 1, Block.Air)
  const mid = Math.floor(size / 2)
  p.box(mid - 1, 1, 0, mid + 1, 5, inset, Block.Air)
  windows(p, size, 12)
  for (const y of [10, 16, 22]) {
    if (y >= shaft - 2) continue
    p.box(inset, y, inset, size - inset, y, inset, Block.VioletAbbeyWindow)
    p.box(inset, y + 4, inset, size - inset, y + 4, size - inset, Block.DockBrass)
  }
  const rear = size - inset
  for (const floor of [14, 20, 26]) {
    if (floor >= shaft) continue
    p.box(inset + 1, floor + 1, mid, inset + 1, floor + 2, mid + 1, Block.Bookcase)
    p.cell(mid, floor + 1, mid, floor === 20 ? Block.ChartPlinth : Block.OakParquet)
    p.cell(mid, floor + 2, mid, floor === 20 ? Block.AmethystVault : Block.PotionBottles)
    p.box(mid, floor + 4, inset, mid, floor + 4, inset + 2, Block.CedarBoards)
    p.cell(mid, floor + 3, inset + 2, Block.HangingLantern)
  }
  // Keep the shaft continuous through every brass landing.
  p.box(mid, 2, rear - 1, mid, (shaft > 26 ? 26 : 20) + 1, rear - 1, ladder)
  p.box(3, 8, 0, 5, 10, 0, Block.VioletAbbeyWindow)
  const radius = Math.min(8, Math.floor((size - 2 * inset) / 2))
  cone(p, mid, mid, radius, shaft + 1, Block.MageRoofTile)
  p.cell(mid, shaft + radius + 2, mid, Block.Amethyst)
  p.cell(mid, 2, mid, Block.ChartPlinth)
  p.box(mid, 6, inset, mid, 6, mid, Block.CedarBoards)
  p.cell(mid, 5, mid, Block.HangingLantern)
  p.cell(mid, 3, mid, Block.PotionBottles)
  p.cell(mid + 2, 2, mid, Block.Bookcase)
}

function placeChapel(p: Draw, size: number) {
  const wallTop = size >= 28 ? 18 : 14
  shell(p, size, wallTop, Block.Marble)
  const mid = Math.floor(size / 2)
  p.box(mid - 1, 1, 0, mid + 1, 6, 0, Block.Air)
  p.box(mid - 2, 8, 0, mid + 2, 12, 0, Block.VioletAbbeyWindow)
  windows(p, size, wallTop)
  belts(p, size, wallTop)
  p.box(2, 3, 0, 3, wallTop - 4, 0, Block.VioletAbbeyWindow)
  p.box(size - 3, 3, 0, size - 2, wallTop - 4, 0, Block.VioletAbbeyWindow)
  gable(p, 0, 0, size, size, wallTop + 1, Block.MageRoofTile, Math.min(10, Math.floor((size - 1) / 2)))
  cone(p, mid, size - 4, 3, wallTop + 1, Block.MageRoofTile)
  p.cell(mid, wallTop + 8, size - 4, Block.Amethyst)
  cornerTurret(p, size - 3, 2, wallTop)
  for (const x of [mid - 4, mid + 4]) {
    for (let z = 6; z < size - 4; z += 4) p.box(x - 1, 1, z, x + 1, 1, z, Block.UpholsteredBench)
    p.box(x, 5, size - 3, x, 5, size, Block.DockBrass)
    p.cell(x, 4, size - 3, Block.HangingLantern)
    p.cell(x, 1, size - 3, Block.ChartPlinth)
  }
}

function shell(p: Draw, size: number, wallTop: number, stone: number) {
  p.box(0, 1, 0, size, wallTop, size, stone)
  p.box(1, 1, 1, size - 1, wallTop - 1, size - 1, Block.Air)
  p.box(0, 1, 0, size, 1, 0, Block.CutStone)
  p.box(0, 1, size, size, 1, size, Block.CutStone)
  p.box(0, 1, 0, 0, 1, size, Block.CutStone)
  p.box(size, 1, 0, size, 1, size, Block.CutStone)
}

function windows(p: Draw, size: number, wallTop: number) {
  const mid = Math.floor(size / 2)
  const levels = [[2, 4], [8, 10], ...(wallTop >= 16 ? [[14, 16] as const] : [])]
  for (const [y0, y1] of levels) {
    panes(p, 2, Math.max(2, mid - 3), y0, y1, 0, 'x')
    panes(p, mid + 3, size - 2, y0, y1, 0, 'x')
  }
  for (const edge of [0, size]) panes(p, 5, size - 3, 8, 10, edge, 'z')
  panes(p, 2, size - 2, 8, 10, size, 'x')
}

/** Two-block windows with a marble pier between them. The first pane starts on `from`. */
function panes(p: Draw, from: number, to: number, y0: number, y1: number, fixed: number, axis: 'x' | 'z') {
  for (let i = from; i + 1 <= to; i += 4) {
    if (axis === 'x') p.box(i, y0, fixed, i + 1, y1, fixed, Block.VioletAbbeyWindow)
    else p.box(fixed, y0, i, fixed, y1, i + 1, Block.VioletAbbeyWindow)
  }
}

function belts(p: Draw, size: number, wallTop: number) {
  for (const y of [6, 12]) {
    if (y >= wallTop) continue
    p.box(0, y, 0, size, y, 0, Block.DockBrass)
    p.box(0, y, size, size, y, size, Block.DockBrass)
    p.box(0, y, 0, 0, y, size, Block.DockBrass)
    p.box(size, y, 0, size, y, size, Block.DockBrass)
  }
}

function dormer(p: Draw, mid: number, wallTop: number) {
  p.box(mid - 1, wallTop + 2, 0, mid + 1, wallTop + 5, 1, Block.Marble)
  p.box(mid, wallTop + 3, 0, mid, wallTop + 4, 0, Block.VioletAbbeyWindow)
  p.box(mid - 1, wallTop + 6, 0, mid + 1, wallTop + 6, 1, Block.MageRoofTile)
}

function cornerTurret(p: Draw, x: number, z: number, wallTop: number) {
  const top = wallTop + 4
  p.box(x - 2, 1, z - 2, x + 2, top, z + 2, Block.Marble)
  p.box(x - 1, 2, z - 1, x + 1, top - 2, z + 1, Block.Air)
  p.box(x - 2, 8, z - 2, x + 2, 10, z - 2, Block.VioletAbbeyWindow)
  p.box(x - 2, wallTop, z - 2, x + 2, wallTop, z + 2, Block.DockBrass)
  cone(p, x, z, 3, top + 1, Block.MageRoofTile)
  p.cell(x, top + 5, z, Block.DockBrass)
}

function placeHall(p: Draw, x: number, z: number, width: number, depth: number, height: number, wall: number) {
  p.box(x, 1, z, x + width, height, z + depth, wall)
  p.box(x + 1, 1, z + 1, x + width - 1, height - 1, z + depth - 1, Block.Air)
  const door = x + Math.floor(width / 2) - 1
  p.box(door, 1, z, door + 3, 6, z, Block.Air)
  p.box(door - 1, 7, z - 1, door + 4, 7, z, Block.MageRoofTile)
  p.box(door, 9, z, door + 3, 12, z, Block.VioletAbbeyWindow)
  p.box(x + 2, height - 5, z, x + width - 2, height - 3, z, Block.VioletAbbeyWindow)
  p.box(x + width, height - 5, z + 6, x + width, height - 3, z + depth - 4, Block.VioletAbbeyWindow)
  p.box(x, height - 5, z + 6, x, height - 5, z + depth - 4, Block.VioletAbbeyWindow)
  for (const y of [7, height - 1]) {
    p.box(x, y, z, x + width, y, z, Block.DockBrass)
    p.box(x, y, z + depth, x + width, y, z + depth, Block.DockBrass)
    p.box(x, y, z, x, y, z + depth, Block.DockBrass)
    p.box(x + width, y, z, x + width, y, z + depth, Block.DockBrass)
  }
  for (let i = 6; i < width - 4; i += 7) {
    p.box(x + i, 1, z - 1, x + i + 1, 6, z, wall)
    p.box(x + i, 1, z + 3, x + i, height - 6, z + 3, Block.Marble)
    p.box(x + i, 1, z + depth - 3, x + i, height - 6, z + depth - 3, Block.Marble)
  }
  for (const [tx, tz] of [[x + 6, z + 6], [x + width - 6, z + 6], [x + 6, z + depth - 6], [x + width - 6, z + depth - 6]]) {
    p.box(tx - 2, 1, tz - 2, tx + 2, height + 8, tz + 2, Block.Marble)
    p.box(tx - 1, 2, tz - 1, tx + 1, height + 6, tz + 1, Block.Air)
    p.box(tx - 2, 10, tz - 2, tx + 2, 12, tz - 2, Block.VioletAbbeyWindow)
    cone(p, tx, tz, 3, height + 9, Block.MageRoofTile)
    p.cell(tx, height + 13, tz, Block.Amethyst)
  }
  gable(p, x, z, width, depth, height + 1, Block.MageRoofTile, Math.min(12, Math.floor(width / 3)))
  for (const side of [x + 3, x + width - 3]) {
    p.box(side, 1, z + 5, side, 1, z + depth - 5, Block.OakParquet)
    p.box(side, 5, z + 5, side === x + 3 ? x : x + width, 5, z + 5, Block.DockBrass)
    p.cell(side, 4, z + 5, Block.HangingLantern)
    p.cell(side, 2, z + 5, Block.PotionBottles)
    p.cell(side, 2, z + depth - 5, Block.FreightCrate)
  }
  p.cell(door + 1, 1, z + 3, Block.UpholsteredBench)
}

function gable(p: { box: Box }, x: number, z: number, width: number, depth: number, base: number, roof: number, rise = 8) {
  const courses = Math.max(4, Math.min(rise, Math.floor((Math.min(width, depth) - 1) / 2)))
  for (let course = 0; course < courses; course++) {
    p.box(x + course, base + course, z, x + width - course, base + course, z + depth, roof)
  }
}

function cone(p: { box: Box }, x: number, z: number, radius: number, base: number, roof: number) {
  for (let course = 0; course <= radius; course++) {
    const reach = radius - course
    p.box(x - reach, base + course, z - reach, x + reach, base + course, z + reach, roof)
  }
}

function placePlaza(p: { box: Box; cell: (x: number, y: number, z: number, block: number) => void }, x: number, z: number, span: number, wall: number) {
  p.box(x - span, 0, z - span, x + span, 0, z + span, Block.MarbleTiles)
  p.box(x - span, 1, z - span, x + span, 8, z + span, Block.Air)
  p.box(x - 2, 0, z - 2, x + 2, 0, z + 2, Block.Water)
  p.box(x - 3, 1, z - 3, x + 3, 1, z - 3, wall)
  p.box(x - 3, 1, z + 3, x + 3, 1, z + 3, wall)
  p.box(x - 3, 1, z - 3, x - 3, 1, z + 3, wall)
  p.box(x + 3, 1, z - 3, x + 3, 1, z + 3, wall)
  p.cell(x, 1, z, Block.Air)
  for (const side of [-span + 2, span - 2]) {
    p.cell(x + side, 1, z, Block.WoodenSeat)
    p.cell(x, 1, z + side, Block.WoodenSeat)
  }
  for (let i = -span + 3; i <= span - 3; i += 4) {
    for (const [cx, cz] of [[x + i, z - span + 1], [x + i, z + span - 1], [x - span + 1, z + i], [x + span - 1, z + i]]) {
      p.box(cx, 1, cz, cx, 8, cz, Block.Marble)
      p.cell(cx, 9, cz, Block.DockBrass)
    }
  }
  p.box(x - span + 1, 7, z - span + 1, x + span - 1, 7, z - span + 1, Block.MageRoofTile)
  p.box(x - span + 1, 7, z + span - 1, x + span - 1, 7, z + span - 1, Block.MageRoofTile)
  p.box(x - span + 1, 7, z - span + 1, x - span + 1, 7, z + span - 1, Block.MageRoofTile)
  p.box(x + span - 1, 7, z - span + 1, x + span - 1, 7, z + span - 1, Block.MageRoofTile)
  p.cell(x, 6, z + span - 1, Block.PaperLantern)
}

function furnish(p: { cell: (x: number, y: number, z: number, block: number) => void }, x: number, z: number,
  name: typeof wards[number], focus: typeof wards[number]) {
  if (name === 'Markt') p.cell(x, 1, z, Block.FreightCrate)
  if (name === 'Herberge') p.cell(x, 1, z, Block.WoodenSeat)
  if (name === 'Bibliothek') p.cell(x, 1, z, Block.Bookcase)
  if (name === 'Brunnen') p.cell(x, 0, z, Block.Water)
  if (name === focus && name === 'Markt') p.cell(x, 2, z, Block.PotionBottles)
}
