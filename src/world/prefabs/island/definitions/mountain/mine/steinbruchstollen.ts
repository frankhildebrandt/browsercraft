import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const widths = ['Schmal', 'Breit'] as const
const depths = ['Kurz', 'Mittel'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const
const cuts = ['Grob', 'Glatt', 'Quader'] as const

/** Half-width of the quarry gallery. */
export function quarryHalf(name: typeof widths[number]) { return name === 'Breit' ? 3 : 2 }

/** How far the dressing floor runs into the slope. */
export function quarryLength(name: typeof depths[number]) { return name === 'Mittel' ? 4 : 3 }

export function quarryBlock(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Schiefer') return Block.SlateAshlar
  return Block.GraniteAshlar
}

export default definePrefab({
  lore: { stories: [
    'Im Steinbruchstollen hörten die Männer nachts Schritte. Als sie stillhielten, fanden sie das Echo einer lockeren Platte. Sie stützten die Decke ab und die Schritte hörten auf.',
  ] },
  id: 'mine-4', name: 'Steinbruchstollen', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 5, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Tiefe', depths)
  const rock = p.appearance('Stein', stones)
  const cut = p.appearance('Schnitt', cuts)
  const sealed = p.appearance('Verschluss', ['Offen', 'Brettertor']) === 'Brettertor'
  const w = quarryHalf(span)
  const l = quarryLength(depth)
  const { stone } = p.palette
  const dressed = quarryBlock(rock)
  p.foundation(w, l + 1, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  for (const x of [-w, w]) p.box(x, 1, -l, x, 3, l, stone)
  p.box(-w, 1, -l, w, 3, -l, stone)
  p.box(-(w - 1), 3, 1 - l, w - 1, 3, l, stone)
  p.box(-(w - 1), 1, 1 - l, w - 1, 2, l - 1, Block.Air)
  p.box(-1, 1, l, 1, 2, l, Block.Air)
  for (let x = 1 - w; x <= w - 1; x++) {
    if (cut !== 'Grob') p.cell(x, 2, -l, dressed)
    if (cut === 'Quader') p.cell(x, 1, -l, dressed)
  }
  p.cell(w + 1, 1, l, dressed)
  p.cell(w + 1, 1, l - 1, dressed)
  if (cut === 'Quader') p.cell(w + 1, 2, l, dressed)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, l + 1, 1, 0, l + 1, stone)
  p.box(-1, 1, l + 1, 1, 3, l + 1, Block.Air)
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  approach(p, l + 2)
  p.treasure(1, 1, -1, [
    { id: Item.IronPick, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -1, Block.FreightCrate)

  p.describe('Hofbreite', span === 'Breit' ? 7 : 5)
  p.describe('Hoflänge', l * 2 + 1)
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
  p.describe('KistenZ', -1)
})
