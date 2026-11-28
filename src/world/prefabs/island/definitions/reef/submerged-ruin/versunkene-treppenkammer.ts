import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const counts = [3, 4, 5] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const marks = ['Moos', 'Laterne', 'Muschel'] as const

/** Step positions beside the flat aisle. The walk stays on x = 0. */
export function stepZs(count: typeof counts[number]) {
  const zs: number[] = []
  for (let index = 0; index < count; index++) zs.push(1 - index)
  return zs
}

export function chamberHalf(count: typeof counts[number]) {
  return count + 1
}

export function chamberStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export function stepMark(name: typeof marks[number]) {
  if (name === 'Laterne') return Block.QuartzLantern
  if (name === 'Muschel') return Block.ShellRelief
  return Block.GlowMoss
}

export default definePrefab({
  lore: { stories: [
    'Die unterste Treppe war so ausgetreten, dass der Führer an einen zweiten Raum glaubte. Er tastete sich seitlich vor und fand die Tür, die der Sand längst verschlossen hatte.',
  ] },
  id: 'submerged-ruin-8', name: 'Versunkene Treppenkammer', family: 'submerged-ruin', site: 'reef',
  profile: { width: 4, length: 7, height: 7, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Stufen', counts)
  const rock = p.appearance('Stein', stones)
  const mark = p.appearance('Mal', marks)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = chamberHalf(count)
  const stone = chamberStone(rock)
  const zs = stepZs(count)
  p.foundation(2, half, p.palette.stone, -1)
  p.box(-2, 0, -half, 2, 0, half, Block.Sand)
  p.box(-2, 1, -half, -2, 4, half, stone)
  p.box(2, 1, -half, 2, 3, half, stone)
  p.box(0, 4, -half, 2, 4, half, Block.SlateRoof)
  zs.forEach((z, index) => p.box(-1, 1, z, -1, index + 1, z, stone))
  p.cell(-1, count + 1, zs[count - 1], stepMark(mark))
  p.box(0, 1, -half, 0, 3, half, Block.Air)
  p.cell(2, 4, 0, Block.GlowMoss)
  p.cell(3, 1, 0, Block.Water)
  if (sealed) p.cell(0, 1, -half, Block.OakGate + p.rotation % 2)
  approach(p, half + 1)
  p.treasure(1, 1, 1, [
    { id: Item.Diamond, count: count - 2 },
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
  p.describe('TürZ', -half)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', 2)
  p.describe('MoosY', 4)
  p.describe('MoosZ', 0)
})
