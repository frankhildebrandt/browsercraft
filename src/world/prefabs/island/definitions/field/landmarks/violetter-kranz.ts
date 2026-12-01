import { Block, Item } from '../../../../../block-ids'
import { hashAt } from '../../../../../noise'
import { definePrefab } from '../../../prefab-design'

import { violetStreetHouse } from '../../../parts/toolkit/violet-buildings'
import { districtLots, hallAt, plazaAt } from '../../../parts/violet-city/district-plan'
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
const halves = [64, 128, 256] as const

/** About one island in twenty-five attempts this city. The roll does not touch other placements. */
export const VIOLET_CITY_CHANCE = 0.04
export const VIOLET_CITY_TAG = 8801
const southRim = 9

export type VioletCityHalf = typeof halves[number]

export function violetCityAppears(seed: number) {
  return hashAt(0, VIOLET_CITY_TAG, 0, seed) < VIOLET_CITY_CHANCE
}

/** Keep the same island-size tiers while halving each former span. */
export function violetCityHalfFor(width: number, depth: number, seed: number): VioletCityHalf | undefined {
  const room = Math.floor(depth / 2) + southRim - 8
  const cap = Math.min(Math.floor(room / 2), Math.floor((width - 16) / 2))
  const options = halves.filter(half => 2 * half <= cap)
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
  const plaza = plazaAt(half)
  const hall = hallAt(half)
  const ratio = p.appearance('Stadtform', ['Rund', 'Leicht oval', 'Oval'])
  const depth = Math.round(half * (ratio === 'Rund' ? 1 : ratio === 'Oval' ? .85 : .93))
  const gate = depth - (half === 64 ? 27 : 32)
  p.describe('Grösse', half * 2)
  p.describe('Nord-Süd-Spanne', depth * 2)
  skyIsland(p, half, depth)
  const ringHouses = inhabitedRing(p, half, depth, wall)
  for (const side of [-1, 1]) {
    p.box(side * 4, 0, 15 - depth, side * 4, 0, depth - 15, Block.BasinMosaic)
    p.box(-half + 3, 0, side * 4, half - 3, 0, side * 4, Block.BasinMosaic)
  }
  const lots = districtLots(p, half, depth, citadel)
  for (const { x, z, size, kind, turn, variant } of lots) {
    // A quarter turn moves the local square into the negative half of one or both axes.
    p.place(violetStreetHouse, [x + (turn === 1 || turn === 2 ? size : 0), 0,
      z + (turn >= 2 ? size : 0)], { size, kind, variant }, turn)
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
  p.cell(1, 2, 4, Block.GlowMoss)
  if (sealed) p.cell(0, 1, gate, Block.OakGate + p.rotation % 2)
  leyShrine(p)
  p.treasure(1, 1, 0, [
    { id: Item.Opal, count: half >= 256 ? 3 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(2, 2, -1, Block.LeyLight)
  p.cell(2, 1, -1, Block.ChartPlinth)

  promenade(p, gate + 6, citadel, ward, half === 64)
  p.treasure(hall.x + 3, 1, hall.z + 4, [{ id: Item.Opal, count: 1 }])
  fountain(p, plaza.x, plaza.z)
  arcaneWards(p, half)
  p.describe('Ringhäuser', ringHouses)
  p.describe('Hofbreite', half * 2)
  p.describe('Hoflänge', depth * 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Stadthäuser', lots.length)
  p.describe('Räume', lots.length + ringHouses + 4)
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
