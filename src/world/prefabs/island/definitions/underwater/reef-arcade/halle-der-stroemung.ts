import { Block, Item } from '../../../../../block-ids'
import { diveAccess, drownedGate } from '../../../parts/drowned-portico'
import { definePrefab } from '../../../prefab-design'

const lengths = ['Kurz', 'Mittel', 'Lang'] as const
const stones = ['Kalk', 'Basalt', 'Marmor'] as const
const currents = ['Still', 'Fließend', 'Leuchtend'] as const

/** How far the hall and its current channel run. */
export function hallHalf(name: typeof lengths[number]) {
  if (name === 'Lang') return 5
  if (name === 'Mittel') return 4
  return 3
}

export function hallStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Marmor') return Block.MarbleTiles
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Die Hallenströmung trug einem Taucher den verlorenen Meißel davon. Beim nächsten Wechsel legte sie ihn fast an dieselbe Stelle zurück. Er lernte an diesem Tag Geduld.',
  ] },
  id: 'reef-arcade-8', name: 'Halle der Strömung', family: 'reef-arcade', site: 'reef',
  profile: { width: 4, length: 6, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const length = p.appearance('Länge', lengths)
  const rock = p.appearance('Stein', stones)
  const current = p.appearance('Strom', currents)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = hallHalf(length)
  const stone = hallStone(rock)
  p.foundation(3, half, p.palette.stone, -1)
  p.box(-2, 0, -half, 3, 0, half, Block.Sand)
  p.box(-2, 1, -half, -2, 3, half, stone)
  p.box(3, 1, -half, 3, 3, half, stone)
  p.box(-2, 4, -half, 3, 4, half, Block.SlateRoof)
  p.cell(0, 4, 0, Block.Water)
  p.box(0, 1, -half, 0, 3, half, Block.Water)
  if (current !== 'Still') p.box(2, 0, -half, 2, 0, half, Block.Water)
  if (current === 'Leuchtend') p.cell(2, 1, 0, Block.GlowMoss)
  p.glowMoss(-2, 5, 0)
  if (sealed) drownedGate(p, -half)
  diveAccess(p, half + 1)
  p.treasure(1, 1, 1, [
    { id: Item.Windgrain, count: half - 2 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 6)
  p.describe('Hoflänge', half * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -half)
  p.describePoint('Stand', 0, 1, 1)
  p.describePoint('Kisten', 1, 1, 1)
})
