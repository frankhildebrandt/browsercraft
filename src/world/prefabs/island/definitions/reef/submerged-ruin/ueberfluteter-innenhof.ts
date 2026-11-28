import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const sizes = ['Klein', 'Mittel', 'Gross'] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const floors = ['Trocken', 'Nass', 'Moosig'] as const

/** Half-width of the court. The gallery walk is the south rim. */
export function courtHalf(size: typeof sizes[number]) {
  if (size === 'Gross') return 5
  if (size === 'Mittel') return 4
  return 3
}

export function courtStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Im Hof lag noch das Spielbrett der letzten Bewohner. Der Ton war weggewaschen, doch im Kalk saßen die roten Spielsteine fest. Niemand hat die Partie zu Ende gesetzt.',
  ] },
  id: 'submerged-ruin-7', name: 'Überfluteter Innenhof', family: 'submerged-ruin', site: 'reef',
  profile: { width: 6, length: 6, height: 5, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const size = p.appearance('Hof', sizes)
  const rock = p.appearance('Stein', stones)
  const floor = p.appearance('Becken', floors)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = courtHalf(size)
  const stone = courtStone(rock)
  p.foundation(half, half, p.palette.stone, -1)
  p.box(-half, 0, -half, half, 0, half, Block.Sand)
  p.box(-half, 1, -half, half, 3, -half, stone)
  p.box(-half, 1, -half, -half, 3, half - 1, stone)
  p.box(half, 1, -half, half, 3, half - 1, stone)
  p.box(-half, 4, half - 1, half, 4, half, Block.SlateRoof)
  p.box(-half, 1, half, half, 3, half, Block.Air)
  if (floor === 'Nass') p.box(-1, 0, -1, 1, 0, 1, Block.Water)
  if (floor === 'Moosig') p.cell(0, 1, 0, Block.GlowMoss)
  p.cell(-half, 4, -half, Block.GlowMoss)
  if (sealed) p.cell(-half, 1, half, Block.OakGate + p.rotation % 2)
  approach(p, half + 1)
  p.treasure(0, 1, half - 1, [
    { id: Item.Ruby, count: half - 2 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(0, 2, half - 1, Block.FreightCrate)

  p.describe('Hofbreite', half * 2 + 1)
  p.describe('Hoflänge', half * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', -half)
  p.describe('TürY', 1)
  p.describe('TürZ', half)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', half)
  p.describe('KistenX', 0)
  p.describe('KistenY', 1)
  p.describe('KistenZ', half - 1)
  p.describe('MoosX', -half)
  p.describe('MoosY', floor === 'Moosig' ? 1 : 4)
  p.describe('MoosZ', floor === 'Moosig' ? 0 : -half)
})
