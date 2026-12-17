import { Block, Item } from '../../../../../block-ids'
import { diveAccess, drownedGate } from '../../../parts/drowned-portico'
import { definePrefab } from '../../../prefab-design'

const counts = [2, 3, 4] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const flows = ['Trocken', 'Nass', 'Moosig'] as const

/** Spring basins beside the aisle. The walk stays on x = 0. */
export function springZs(count: typeof counts[number]) {
  if (count === 2) return [-2, 2]
  if (count === 3) return [-2, 0, 2]
  return [-3, -1, 1, 3]
}

export function springStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Das Wasser in der Quellarkade schmeckte selbst mitten im Salzwasser süß. Ein erschöpfter Taucher kam damit heim und führte später die ganze dürstende Mannschaft zur Küstenquelle.',
  ] },
  id: 'reef-arcade-5', name: 'Quellarkade', family: 'reef-arcade', site: 'reef',
  profile: { width: 4, length: 6, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Quellen', counts)
  const rock = p.appearance('Stein', stones)
  const flow = p.appearance('Fluss', flows)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = springStone(rock)
  const zs = springZs(count)
  p.foundation(3, 4, p.palette.stone, -1)
  p.box(-2, 0, -4, 3, 0, 4, Block.Sand)
  for (const z of zs) {
    p.box(-2, 1, z, -2, 3, z, stone)
    p.box(-2, 4, z, 0, 4, z, Block.SlateRoof)
    if (flow === 'Nass') p.cell(2, 0, z, Block.Water)
    if (flow === 'Moosig') p.cell(2, 1, z, Block.GlowMoss)
  }
  p.box(0, 1, -4, 0, 3, 4, Block.Water)
  p.glowMoss(-2, 5, zs[0])
  p.cell(3, 1, 0, Block.Water)
  if (sealed) drownedGate(p, -4)
  diveAccess(p, 5)
  p.treasure(1, 1, 1, [
    { id: Item.Glowfigs, count: count - 1 },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 6)
  p.describe('Hoflänge', 9)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -4)
  p.describePoint('Stand', 0, 1, 1)
  p.describePoint('Kisten', 1, 1, 1)
})
