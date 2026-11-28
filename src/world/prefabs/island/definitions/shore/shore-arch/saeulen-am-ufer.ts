import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const counts = [3, 4, 5] as const
const stones = ['Kalk', 'Marmor', 'Basalt'] as const
const capitals = ['Schlicht', 'Laterne', 'Fahne'] as const

/** Column positions along the shore. The path stays one block inland. */
export function columnXs(count: typeof counts[number]) {
  const xs: number[] = []
  for (let x = 1 - count; x <= count - 1; x += 2) xs.push(x)
  return xs
}

export function columnHalf(count: typeof counts[number]) {
  return count + 1
}

/** Shaft height. Neighbours differ so the row is not a flat colonnade. */
export function columnHeight(index: number) {
  return 4 + (index % 3)
}

export function columnStone(name: typeof stones[number]) {
  if (name === 'Marmor') return Block.MarbleTiles
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Die Säulen werfen am längsten Tag einen einzigen langen Schatten. Dort vergrub ein Mädchen ihren Kinderschatz. Sechzig Jahre später fand sie ihn ohne einen Spatenstich zu viel.',
  ] },
  id: 'shore-arch-6', name: 'Säulen am Ufer', family: 'shore-arch', site: 'shore',
  profile: { width: 6, length: 4, height: 9, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Säulen', counts)
  const rock = p.appearance('Stein', stones)
  const capital = p.appearance('Kapitell', capitals)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = columnHalf(count)
  const stone = columnStone(rock)
  const xs = columnXs(count)
  p.foundation(half, 3, p.palette.stone, -1)
  p.box(-half, 0, 1, half, 0, 2, Block.SlateAshlar)
  p.box(-half, 0, -1, half, 0, -1, Block.Water)
  xs.forEach((x, index) => {
    const height = columnHeight(index)
    p.box(x, 1, 0, x, height - 1, 0, stone)
    p.cell(x, height, 0, Block.SlateRoof)
  })
  const crown = capital === 'Fahne' ? xs.length - 1 : Math.floor(xs.length / 2)
  if (capital === 'Laterne') p.cell(xs[crown], columnHeight(crown), 0, Block.QuartzLantern)
  if (capital === 'Fahne') p.cell(xs[crown], columnHeight(crown) + 1, 0, Block.CobaltVane)
  p.box(-half, 1, 1, half, 3, 1, Block.Air)
  p.cell(xs[0], columnHeight(0) + 1, 0, Block.GlowMoss)
  if (sealed) p.cell(-half, 1, 1, Block.OakGate + p.rotation % 2)
  approach(p, 2, 0, half)
  p.treasure(0, 1, 2, [
    { id: Item.CopperIngot, count: count - 2 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(0, 2, 2, Block.FreightCrate)

  p.describe('Hofbreite', half * 2 + 1)
  p.describe('Hoflänge', 4)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', -half)
  p.describe('TürY', 1)
  p.describe('TürZ', 1)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 0)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 2)
  p.describe('MoosX', xs[0])
  p.describe('MoosY', columnHeight(0) + 1)
  p.describe('MoosZ', 0)
})
