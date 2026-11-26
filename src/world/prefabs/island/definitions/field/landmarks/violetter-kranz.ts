import { Block, Item } from '../../../../../block-ids'
import { hashAt } from '../../../../../noise'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const rings = ['Eng', 'Weit'] as const
const towers = ['Niedrig', 'Hoch', 'Zwilling'] as const
const walls = ['Violett', 'Marmor', 'Basalt'] as const
const wards = ['Markt', 'Herberge', 'Bibliothek', 'Brunnen'] as const

/** About one island in twenty-five attempts this city. The roll does not touch other placements. */
export const VIOLET_CITY_CHANCE = 0.04
export const VIOLET_CITY_TAG = 8801

export function violetCityAppears(seed: number) {
  return hashAt(0, VIOLET_CITY_TAG, 0, seed) < VIOLET_CITY_CHANCE
}

export function ringRadius(name: typeof rings[number]) { return name === 'Weit' ? 14 : 11 }

export function spireTop(name: typeof towers[number]) { return name === 'Hoch' ? 15 : 10 }

export function wallBlock(name: typeof walls[number]) {
  if (name === 'Marmor') return Block.Marble
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.VioletTuff
}

/** A cell of the outer ring, with the four streets left open. */
export function onCityWall(x: number, z: number, radius: number) {
  const distance = Math.hypot(x, z)
  if (distance < radius - 1.15 || distance > radius + .45) return false
  return Math.abs(x) > 1 && Math.abs(z) > 1
}

const wardAt = {
  Markt: [6, 6],
  Herberge: [-6, 6],
  Bibliothek: [6, -6],
  Brunnen: [-6, -6],
} as const

export default definePrefab({
  id: 'violet-ring-city', name: 'Violetter Kranz', family: 'violet-city', site: 'field',
  landmark: true, trimOffset: 0,
  profile: { width: 16, length: 16, height: 20, groundProbeReach: 16, maxGroundRelief: 10, requiresAccess: true },
}, p => {
  const ring = p.appearance('Kranz', rings)
  const tower = p.appearance('Turm', towers)
  const wallName = p.appearance('Mauer', walls)
  const ward = p.appearance('Viertel', wards)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const radius = ringRadius(ring)
  const top = spireTop(tower)
  const wall = wallBlock(wallName)
  p.foundation(radius, radius + 1, wall, -1)
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (Math.hypot(x, z) > radius + .2) continue
    const street = Math.abs(x) <= 1 || Math.abs(z) <= 1
    p.cell(x, 0, z, street ? Block.MarbleTiles : Block.VioletTuff)
    if (onCityWall(x, z, radius)) p.box(x, 1, z, x, 4, z, wall)
  }
  for (const [name, [cx, cz]] of Object.entries(wardAt) as [typeof wards[number], readonly [number, number]][]) {
    p.box(cx - 1, 1, cz - 1, cx + 1, 3, cz + 1, wall)
    p.box(cx, 1, cz, cx, 2, cz, Block.Air)
    p.cell(cx, 4, cz, name === ward ? Block.PaperLantern : wall)
  }
  p.box(-4, 1, -4, 4, 6, 4, wall)
  p.box(-3, 1, -3, 3, 5, 3, Block.Air)
  p.box(-1, 1, 4, 1, 3, 4, Block.Air)
  for (const x of [-4, 4]) p.cell(x, 3, 0, Block.VioletAbbeyWindow)
  p.cell(0, 3, -4, Block.VioletAbbeyWindow)
  p.box(0, 6, -2, 0, top - 1, -2, wall)
  p.cell(0, top, -2, Block.Amethyst)
  if (tower === 'Zwilling') for (const x of [-3, 3]) {
    p.box(x, 6, -2, x, 11, -2, wall)
    p.cell(x, 12, -2, Block.DockBrass)
  }
  for (const x of [-3, 3]) {
    p.box(x, 1, radius - 1, x, 8, radius - 1, wall)
    p.cell(x, 3, radius - 1, Block.VioletAbbeyWindow)
    p.cell(x, 9, radius - 1, Block.DockBrass)
  }
  for (let z = -radius; z <= radius; z++) if (Math.abs(z) > 4) p.box(-1, 1, z, 1, 3, z, Block.Air)
  for (let x = -radius; x <= radius; x++) if (Math.abs(x) > 4) p.box(x, 1, -1, x, 3, 1, Block.Air)
  p.cell(6, 1, 6, Block.FreightCrate)
  p.cell(-6, 1, 6, Block.WoodenSeat)
  p.cell(6, 1, -6, Block.Bookcase)
  p.cell(-6, 0, -6, Block.Water)
  p.cell(1, 2, 2, Block.GlowMoss)
  if (sealed) p.cell(0, 1, radius, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, radius + 1, 1, 0, radius + 1, wall)
  p.box(-1, 1, radius + 1, 1, 3, radius + 1, Block.Air)
  for (let z = radius + 2; z <= radius + 8; z++) {
    const tread = radius + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  approach(p, radius + 2)
  p.treasure(1, 1, 0, [
    { id: Item.Opal, count: tower === 'Hoch' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 0, Block.FreightCrate)

  p.describe('Hofbreite', radius * 2 + 1)
  p.describe('Hoflänge', radius * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 5)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', radius)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
})
