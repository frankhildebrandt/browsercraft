import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const counts = [4, 5, 6] as const
const marks = ['Amethyst', 'Glut', 'Linse'] as const
const stones = ['Granit', 'Schiefer', 'Marmor'] as const

/** How many treads climb to the landing. */
export function stairCount(name: typeof counts[number]) { return name }

export function stairStone(name: typeof stones[number]) {
  if (name === 'Schiefer') return Block.SlateAshlar
  if (name === 'Marmor') return Block.Marble
  return Block.GraniteAshlar
}

export function stairSteps(name: typeof stones[number]) {
  if (name === 'Schiefer') return Block.SlateAshlarStairs
  if (name === 'Marmor') return Block.MarbleStairs
  return Block.StoneStairs
}

export function starBlock(name: typeof marks[number]) {
  if (name === 'Glut') return Block.Glow
  if (name === 'Linse') return Block.Sunlens
  return Block.Amethyst
}

export default definePrefab({
  lore: { stories: [
    'Jede Stufe hieß nach einem Stern, damit die Kinder im Dunkeln zählen konnten. Wer oben ankam, hatte den halben Nachthimmel aufsagen gelernt.',
  ] },
  id: 'observatory-7', name: 'Sternentreppe', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 4, length: 10, height: 8, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const flight = p.appearance('Stufen', counts)
  const markName = p.appearance('Stern', marks)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const count = stairCount(flight)
  const stone = stairStone(rock)
  const steps = stairSteps(rock) + (p.rotation + 2) % 4
  const star = starBlock(markName)
  p.foundation(2, count + 1, p.palette.stone, -1)
  p.box(-1, 1, -1, 2, count + 3, count + 1, Block.Air)
  for (let i = 0; i < count; i++) {
    const z = count - i
    p.box(0, 0, z, 1, 0, z, steps)
    p.box(0, 1, z, 1, 3, z, Block.Air)
    p.box(-1, 1, z, -1, 1 + i, z, stone)
    p.cell(-1, 2 + i, z, star)
  }
  p.box(-1, 0, 0, 2, 0, 0, stone)
  p.box(0, 0, -1, 0, 0, -1, stone)
  p.box(0, 1, -1, 1, 3, 0, Block.Air)
  p.cell(0, 1, -1, star)
  p.cell(-1, 1, 0, stone)
  p.cell(-1, 2, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, count, Block.OakGate + p.rotation % 2)
  approach(p, count + 1)
  p.treasure(1, 1, 1, [
    { id: Item.Crystal, count: count === 6 ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 3)
  p.describe('Hoflänge', count + 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', count)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', -1)
  p.describe('MoosY', 2)
  p.describe('MoosZ', 0)
})
