import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const sizes = ['Klein', 'Mittel', 'Gross'] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const gifts = ['Muschel', 'Tang', 'Laterne'] as const

/** How far the air path runs past the altar. */
export function altarHalf(size: typeof sizes[number]) {
  if (size === 'Gross') return 5
  if (size === 'Mittel') return 4
  return 3
}

/** Footprint of the slab. The path stays at x = 4. */
export function altarSpan(size: typeof sizes[number]) {
  if (size === 'Gross') return { x0: -2, x1: 2, z0: -2, z1: 2 }
  if (size === 'Mittel') return { x0: -1, x1: 2, z0: -1, z1: 1 }
  return { x0: 0, x1: 2, z0: -1, z1: 1 }
}

export function altarStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export function altarGift(name: typeof gifts[number]) {
  if (name === 'Tang') return Block.RibbonKelp
  if (name === 'Laterne') return Block.QuartzLantern
  return Block.ShellRelief
}

export default definePrefab({
  lore: { stories: [
    'Die Taucher erwarteten am Opferstein kostbaren Schmuck. Sie fanden ausgebesserte Löffel und stumpfe Messer. Offenbar gaben die Leute her, was ihnen wirklich gedient hatte.',
  ] },
  id: 'submerged-ruin-3', name: 'Überfluteter Opferstein', family: 'submerged-ruin', site: 'reef',
  profile: { width: 6, length: 6, height: 5, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const size = p.appearance('Platte', sizes)
  const rock = p.appearance('Stein', stones)
  const gift = p.appearance('Opfer', gifts)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = altarHalf(size)
  const slab = altarSpan(size)
  const stone = altarStone(rock)
  p.foundation(6, half, p.palette.stone, -1)
  p.box(-3, 0, -half, 6, 0, half, Block.Sand)
  p.box(slab.x0, 1, slab.z0, slab.x1, 1, slab.z1, stone)
  p.cell(1, 2, 0, altarGift(gift))
  p.box(-3, 1, 0, -3, 2, 0, stone)
  p.box(4, 1, -half, 4, 3, half, Block.Air)
  p.cell(-3, 3, 0, Block.GlowMoss)
  p.cell(6, 1, 0, Block.Water)
  if (sealed) p.cell(4, 1, -half, Block.OakGate + p.rotation % 2)
  approach(p, half + 1, 0, 4)
  p.treasure(3, 1, 1, [
    { id: Item.Opal, count: half - 2 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(3, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 10)
  p.describe('Hoflänge', half * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 4)
  p.describe('TürY', 1)
  p.describe('TürZ', -half)
  p.describe('StandX', 4)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 3)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', -3)
  p.describe('MoosY', 3)
  p.describe('MoosZ', 0)
})
