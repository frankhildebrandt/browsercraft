import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const widths = ['Schmal', 'Weit'] as const
const stones = ['Basalt', 'Granit', 'Schiefer'] as const
const crowns = ['Zinne', 'Laterne', 'Fahne'] as const

/** Half-width of the cliff wall. The wide gate opens three blocks. */
export function gateHalf(width: typeof widths[number]) {
  return width === 'Weit' ? 4 : 3
}

export function gateStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Schiefer') return Block.SlateAshlar
  return Block.GraniteAshlar
}

/** Cells cut through the cliff. The walk itself stays on x = 0. */
export function passageXs(width: typeof widths[number]) {
  return width === 'Weit' ? [-1, 0, 1] : [0]
}

export default definePrefab({
  lore: { stories: [
    'An der Klippenpforte drehte der Wind eine verlorene Mütze zurück. Der Besitzer lief hinterher und sah die frisch gebrochene Kante gerade noch rechtzeitig.',
  ] },
  id: 'shore-arch-5', name: 'Klippenpforte', family: 'shore-arch', site: 'shore',
  profile: { width: 5, length: 5, height: 10, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const width = p.appearance('Breite', widths)
  const rock = p.appearance('Stein', stones)
  const crown = p.appearance('Krone', crowns)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = gateHalf(width)
  const stone = gateStone(rock)
  p.foundation(half, 4, p.palette.stone, -1)
  p.box(-half, 0, -1, half, 0, 4, Block.SlateAshlar)
  p.box(-half, 1, -1, half, 4, 1, stone)
  p.box(-half, 1, -1, -half, 8, 1, stone)
  p.box(half, 1, -1, half, 8, 1, stone)
  p.box(-half, 1, 2, -half + 1, 3, 3, stone)
  p.box(half - 1, 1, 2, half, 3, 3, stone)
  for (const x of passageXs(width)) p.box(x, 1, -1, x, 3, 1, Block.Air)
  p.box(0, 1, 2, 0, 3, 4, Block.Air)
  p.box(-half, 5, -1, half, 5, 1, Block.SlateRoof)
  p.box(-half, 5, -1, -half, 8, 1, stone)
  p.box(half, 5, -1, half, 8, 1, stone)
  if (crown === 'Zinne') {
    for (let x = -half + 1; x <= half - 1; x++) if (x !== 0 && x % 2 === 0) p.cell(x, 6, 0, stone)
  } else if (crown === 'Laterne') p.cell(0, 5, 0, Block.QuartzLantern)
  else p.cell(half, 9, 0, Block.CobaltVane)
  p.box(-half, 0, -2, half, 0, -2, Block.Water)
  if (sealed) p.cell(0, 1, -1, Block.OakGate + p.rotation % 2)
  p.cell(-half, 4, 2, Block.GlowMoss)
  approach(p, 4)
  p.treasure(1, 1, 2, [
    { id: Item.CliffCapers, count: width === 'Weit' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 2, Block.FreightCrate)

  p.describe('Hofbreite', half * 2 + 1)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -1)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 2)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 2)
  p.describe('MoosX', -half)
  p.describe('MoosY', 4)
  p.describe('MoosZ', 2)
})
