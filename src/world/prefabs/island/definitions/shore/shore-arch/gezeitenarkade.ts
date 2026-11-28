import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const halls = [3, 4, 5] as const
const tides = ['Trocken', 'Nass', 'Moosig'] as const
const stones = ['Kalk', 'Basalt', 'Granit'] as const

/** Pier positions for a hall of this many bays. */
export function pierXs(count: typeof halls[number]) {
  const xs: number[] = []
  for (let x = -count; x <= count; x += 2) xs.push(x)
  return xs
}

export function arcadeStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Granit') return Block.GraniteAshlar
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Unter den Gezeitenbögen trug die Strömung jedes Jahr eine Muschel weiter hinauf. Ein alter Lehrer zeichnete ihre Plätze auf. Sein Heft wurde zur ersten Fluttafel des Dorfs.',
  ] },
  id: 'shore-arch-7', name: 'Gezeitenarkade', family: 'shore-arch', site: 'shore',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Hallen', halls)
  const tide = p.appearance('Flut', tides)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = arcadeStone(rock)
  p.foundation(count, 3, p.palette.stone, -1)
  p.box(-count, 1, 0, count, 5, 3, Block.Air)
  p.box(-count, 0, 0, count, 0, 2, Block.SlateAshlar)
  for (const x of pierXs(count)) {
    p.box(x, 1, 0, x, 3, 0, stone)
    p.box(x, 1, 2, x, 3, 2, stone)
  }
  p.box(-count, 4, 0, count, 4, 2, Block.SlateRoof)
  p.cell(-count, 3, 0, Block.GlowMoss)
  if (tide === 'Moosig') for (const x of pierXs(count)) p.cell(x, 5, 0, Block.GlowMoss)
  p.box(-count, 1, 1, count, 3, 1, Block.Air)
  if (tide === 'Nass') p.box(-count, 0, 3, count, 0, 3, Block.Water)
  if (sealed) p.cell(-count, 1, 1, Block.OakGate + p.rotation % 2)
  p.cell(0, 5, 1, Block.QuartzLantern)
  approach(p, 3)
  p.treasure(1, 1, 2, [
    { id: Item.Saltbeans, count: count - 2 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 2, Block.FreightCrate)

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
  p.describe('KistenZ', 2)
  p.describe('MoosX', -count)
  p.describe('MoosY', tide === 'Moosig' ? 5 : 3)
  p.describe('MoosZ', 0)
})
