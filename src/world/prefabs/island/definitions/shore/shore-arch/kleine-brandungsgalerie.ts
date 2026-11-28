import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const bays = [2, 3] as const
const stones = ['Kalk', 'Holz', 'Basalt'] as const
const sprays = ['Trocken', 'Nass', 'Moosig'] as const

/** Pier positions along the open sea side. */
export function galleryXs(count: typeof bays[number]) {
  const xs: number[] = []
  for (let x = -count; x <= count; x += 2) xs.push(x)
  return xs
}

export function galleryStone(name: typeof stones[number]) {
  if (name === 'Holz') return Block.Log
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'In der schmalen Brandungsgalerie konnte der Bote nur bei Ebbe laufen. Als seine Mutter krank war, übergaben ihm die Leute die Post schon am Eingang. So gewann er den ganzen Rückweg.',
  ] },
  id: 'shore-arch-2', name: 'Kleine Brandungsgalerie', family: 'shore-arch', site: 'shore',
  profile: { width: 4, length: 4, height: 6, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Joche', bays)
  const rock = p.appearance('Stein', stones)
  const spray = p.appearance('Gischt', sprays)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = galleryStone(rock)
  p.foundation(count, 3, p.palette.stone, -1)
  p.box(-count, 0, 0, count, 0, 2, Block.SlateAshlar)
  p.box(-count, 1, 0, count, 3, 0, stone)
  for (const x of galleryXs(count)) p.box(x, 1, 2, x, 3, 2, stone)
  p.box(-count, 4, 0, count, 4, 2, Block.SlateRoof)
  p.box(1, 1, 0, 1, 2, 0, Block.Air)
  p.box(-count, 1, 1, count, 3, 1, Block.Air)
  if (spray === 'Nass') p.box(-count, 0, 3, count, 0, 3, Block.Water)
  if (spray === 'Moosig') for (const x of galleryXs(count)) p.cell(x, 5, 2, Block.GlowMoss)
  p.cell(-count, 3, 0, Block.GlowMoss)
  p.cell(count, 3, 2, Block.FanCoral)
  p.cell(0, 5, 1, Block.QuartzLantern)
  if (sealed) p.cell(-count, 1, 1, Block.OakGate + p.rotation % 2)
  approach(p, 3, 0, count)
  p.treasure(1, 1, 0, [
    { id: Item.Brinefruit, count: count - 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 0, Block.FreightCrate)

  p.describe('Hofbreite', count * 2 + 1)
  p.describe('Hoflänge', 4)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', -count)
  p.describe('TürY', 1)
  p.describe('TürZ', 1)
  p.describe('StandX', 1)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
  p.describe('MoosX', -count)
  p.describe('MoosY', spray === 'Moosig' ? 5 : 3)
  p.describe('MoosZ', spray === 'Moosig' ? 2 : 0)
})
