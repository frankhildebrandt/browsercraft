import { Block, Item } from '../../../../../block-ids'
import { alpsteinHut, hutHearth } from '../../../parts/alpstein-hut'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const lengths = [5, 7] as const
const hearths = ['Ohne', 'Ecke'] as const
const porches = ['Ohne', 'Balken'] as const

/** Half-width of an odd hut span. */
export function hutHalf(span: number) { return (span - 1) / 2 }

export default definePrefab({
  lore: { stories: [
    'Die kleine Hütte war angeblich für zwei zu eng. Nach einer Sturmnacht zählten wir sieben Gäste. Den ganzen nächsten Sommer baute jeder von ihnen eine Handbreit an.',
  ] },
  id: 'refuge-3', name: 'Kleine Almhütte', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Länge', lengths)
  const hearth = p.appearance('Herd', hearths)
  const porch = p.appearance('Vordach', porches)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = hutHalf(span)
  const l = hutHalf(depth)
  const eaves = alpsteinHut(p, w, l)
  p.post(-1, 0, l + 2, p.palette.stone)
  p.workspot('watch', -1, l + 2, [-1, l + 5], 1)
  approach(p, l + 2)
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  if (hearth === 'Ecke') hutHearth(p, 1 - w, 1 - l, eaves)
  else p.cell(1 - w, 1, 1 - l, Block.WoodenSeat)
  if (porch === 'Balken') for (const x of [-w, w]) p.box(x, 1, l + 1, x, 3, l + 1, Block.Boards)
  p.cell(1 - w, 1, 0, Block.DiningTable)
  p.cell(1 - w, 2, 0, Block.PlaceSetting)
  p.cell(w - 1, 1, 1 - l, Block.CopperLantern)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(w - 1, 1, 1, Block.HayBale)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  p.treasure(1, 1, 0, [
    { id: Item.AmberApricots, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 0, Block.FreightCrate)

  p.describe('Hofbreite', span)
  p.describe('Hoflänge', depth)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', l)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
})
