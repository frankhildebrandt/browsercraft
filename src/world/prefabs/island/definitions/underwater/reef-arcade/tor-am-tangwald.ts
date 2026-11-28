import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const woods = ['Dünn', 'Dicht', 'Hoch'] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const crowns = ['Kahl', 'Tang', 'Laterne'] as const

/** Kelp ranks beside the gate. The walk stays on x = 0. */
export function kelpZs(wood: typeof woods[number]) {
  if (wood === 'Dünn') return [-2, 2]
  return [-3, -1, 1, 3]
}

export function kelpTop(wood: typeof woods[number]) {
  return wood === 'Hoch' ? 4 : 2
}

export function kelpStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export function kelpCrown(name: typeof crowns[number]) {
  if (name === 'Tang') return Block.RibbonKelp
  if (name === 'Laterne') return Block.QuartzLantern
  return undefined
}

export default definePrefab({
  lore: { stories: [
    'Am Tor des Tangwalds verlor der Kartierer seine Kreide. Statt Markierungen zu zeichnen, flocht er lockere Zöpfe in den Tang. Die nächste Flut löste alle Spuren wieder auf.',
  ] },
  id: 'reef-arcade-4', name: 'Tor am Tangwald', family: 'reef-arcade', site: 'reef',
  profile: { width: 5, length: 6, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const wood = p.appearance('Wald', woods)
  const rock = p.appearance('Stein', stones)
  const crown = p.appearance('Krone', crowns)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = kelpStone(rock)
  const top = kelpTop(wood)
  const zs = kelpZs(wood)
  p.foundation(4, 4, p.palette.stone, -1)
  p.box(-1, 0, -3, 1, 0, 4, Block.Sand)
  p.box(-2, 1, -1, -2, 3, 1, stone)
  p.box(2, 1, -1, 2, 3, 1, stone)
  p.box(-2, 4, -1, 2, 4, 1, stone)
  for (const z of zs) for (const x of [-3, 3]) {
    p.cell(x, 1, z, stone)
    p.box(x, 2, z, x, top, z, Block.RibbonKelp)
  }
  p.box(0, 1, -3, 0, 3, 4, Block.Air)
  const cap = kelpCrown(crown)
  if (cap !== undefined) p.cell(0, 5, 0, cap)
  p.cell(-2, 5, 1, Block.GlowMoss)
  p.cell(4, 1, 0, Block.Water)
  if (sealed) p.cell(0, 1, -3, Block.OakGate + p.rotation % 2)
  approach(p, 5)
  p.treasure(1, 1, 2, [
    { id: Item.Dewcaps, count: zs.length - 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 2, Block.FreightCrate)

  p.describe('Hofbreite', 9)
  p.describe('Hoflänge', 8)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -3)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 2)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 2)
  p.describe('MoosX', -2)
  p.describe('MoosY', 5)
  p.describe('MoosZ', 1)
})
