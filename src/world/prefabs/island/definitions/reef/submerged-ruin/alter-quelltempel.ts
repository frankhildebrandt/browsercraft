import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const lengths = ['Kurz', 'Mittel', 'Lang'] as const
const stones = ['Kalk', 'Travertin', 'Marmor'] as const
const springs = ['Trocken', 'Nass', 'Moosig'] as const

/** How far the approach runs south of the cella. */
export function templeHalf(name: typeof lengths[number]) {
  if (name === 'Lang') return 5
  if (name === 'Mittel') return 4
  return 3
}

export function templeStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Marmor') return Block.MarbleTiles
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Im Quelltempel sank eine Schale immer gegen die Strömung. Die Forscherin tauchte hinterher und fand den kleinen kalten Zulauf. Das Süßwasser fließt heute noch.',
  ] },
  id: 'submerged-ruin-5', name: 'Alter Quelltempel', family: 'submerged-ruin', site: 'reef',
  profile: { width: 4, length: 6, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const length = p.appearance('Halle', lengths)
  const rock = p.appearance('Stein', stones)
  const spring = p.appearance('Quelle', springs)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = templeHalf(length)
  const stone = templeStone(rock)
  p.foundation(2, half, p.palette.stone, -1)
  p.box(-2, 0, -2, 2, 0, half, Block.Sand)
  p.box(-2, 1, -2, -2, 4, 2, stone)
  p.box(2, 1, -2, 2, 4, 2, stone)
  p.box(-2, 1, -2, 2, 4, -2, stone)
  p.box(-2, 4, -2, 2, 4, 2, Block.SlateRoof)
  p.cell(0, 4, 0, Block.Air)
  p.cell(0, 2, -2, Block.ShellRelief)
  p.box(0, 1, -1, 0, 3, half, Block.Air)
  if (spring === 'Nass') p.cell(-1, 0, -1, Block.Water)
  if (spring === 'Moosig') p.cell(-1, 1, -1, Block.GlowMoss)
  p.cell(-2, 5, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, -1, Block.OakGate + p.rotation % 2)
  approach(p, half + 1)
  p.treasure(1, 1, 1, [
    { id: Item.Emerald, count: half - 2 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', half * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -1)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', -2)
  p.describe('MoosY', spring === 'Moosig' ? 1 : 5)
  p.describe('MoosZ', spring === 'Moosig' ? -1 : 0)
})
