import { Block, Item } from '../../../../../block-ids'
import { hillsideFooting } from '../../../parts/hillside-footing'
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
  profile: { width: 4, length: 10, height: 10, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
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
  const gate = count + 1
  const landing = count + 1
  hillsideFooting(p, 2, gate, stone)
  p.box(-2, 0, -2, 2, count + 4, gate, Block.Air)
  p.box(-1, 0, gate, 2, 0, gate, stone)
  for (const x of [-1, 1]) p.box(x, 1, gate, x, 2, gate, Block.GraniteColumn)
  if (sealed) p.cell(0, 1, gate, Block.OakGate + p.rotation % 2)
  approach(p, gate + 1)

  for (let i = 0; i < count; i++) {
    const z = count - i
    p.box(-1, 0, z, 2, i, z, stone)
    p.box(0, i + 1, z, 1, i + 1, z, steps)
    p.cell(-1, i + 1, z, p.palette.trim)
    p.cell(-1, i + 2, z, star)
    p.cell(2, i + 1, z, Block.StoneFence)
  }
  for (const x of [-2, 2]) for (const z of [-2, 0]) {
    p.box(x, 0, z, x, count, z, Block.GraniteColumn)
    p.cell(x, landing, z, Block.StoneFence)
  }
  p.box(-2, count - 1, -2, 2, count, 0, stone)
  p.cell(0, landing, -1, star)
  p.cell(-1, landing, 0, stone)
  p.glowMoss(-1, landing + 1, 0)
  for (const x of [-1, 1]) {
    p.box(x, landing, -2, x, landing + 2, -2, p.palette.trim)
    p.cell(x, landing + 3, -2, star)
  }
  p.cell(0, landing + 2, -2, Block.Sunlens)
  p.treasure(1, landing, 0, [
    { id: Item.Crystal, count: count === 6 ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.workspot('study', 0, 0, [0, -1], landing)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', count + 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', landing)
  p.describe('Steigung', count)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, gate)
  p.describePoint('Stand', 0, landing, 0)
  p.describePoint('Kisten', 1, landing, 0)
})
