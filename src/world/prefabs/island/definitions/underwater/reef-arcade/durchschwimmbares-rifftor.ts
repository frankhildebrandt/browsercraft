import { Block, Item } from '../../../../../block-ids'
import { diveAccess, drownedGate } from '../../../parts/drowned-portico'
import { definePrefab } from '../../../prefab-design'

const widths = ['Eng', 'Weit'] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const crowns = ['Fächer', 'Röhre', 'Perle'] as const

/** Outer half of the reef frame. The wide gate opens three blocks. */
export function reefHalf(width: typeof widths[number]) {
  return width === 'Weit' ? 3 : 2
}

export function reefStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export function reefCrown(name: typeof crowns[number]) {
  if (name === 'Röhre') return Block.TubeCoral
  if (name === 'Perle') return Block.PearlShell
  return Block.FanCoral
}

export default definePrefab({
  lore: { stories: [
    'Der erste Schwimmer band ein rotes Band ans Tor. Es flatterte beim Gezeitenwechsel zur sicheren Seite. Die späteren Taucher brauchten seine Warnung deshalb nie zu hören.',
  ] },
  id: 'reef-arcade-1', name: 'Durchschwimmbares Rifftor', family: 'reef-arcade', site: 'reef',
  profile: { width: 4, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const width = p.appearance('Breite', widths)
  const rock = p.appearance('Stein', stones)
  const crown = p.appearance('Krone', crowns)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = reefHalf(width)
  const stone = reefStone(rock)
  p.foundation(half, 3, p.palette.stone, -1)
  p.box(-half, 0, -1, half, 0, 1, stone)
  p.box(-1, 0, -2, 1, 0, 3, Block.Sand)
  p.box(-half, 1, -1, half, 4, 1, stone)
  p.box(0, 1, -2, 0, 3, 3, Block.Water)
  if (width === 'Weit') p.box(-1, 1, -1, 1, 3, 1, Block.Water)
  p.box(-1, 4, -1, 1, 4, 1, stone)
  p.cell(0, 5, 0, reefCrown(crown))
  p.glowMoss(-half, 5, 0)
  p.cell(half + 1, 1, 0, Block.Water)
  if (sealed) drownedGate(p, -2)
  diveAccess(p, 4)
  p.treasure(1, 1, 2, [
    { id: Item.GoldIngot, count: width === 'Weit' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 1, 3, Block.FreightCrate)

  p.describe('Hofbreite', half * 2 + 1)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -2)
  p.describePoint('Stand', 0, 1, 2)
  p.describePoint('Kisten', 1, 1, 2)
})
