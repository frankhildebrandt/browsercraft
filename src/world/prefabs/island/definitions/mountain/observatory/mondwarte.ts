import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const radii = ['Klein', 'Gross'] as const
const phases = ['Voll', 'Halb', 'Neu'] as const
const stones = ['Marmor', 'Kalk', 'Quarz'] as const

/** Radius of the crescent, open toward the downhill path. */
export function moonRadius(name: typeof radii[number]) { return name === 'Gross' ? 4 : 3 }

export function moonStone(name: typeof stones[number]) {
  if (name === 'Kalk') return Block.LimestoneAshlar
  if (name === 'Quarz') return Block.QuartzPillar
  return Block.Marble
}

/** Pale disc, a dark half, or a hollow new moon on the back of the crescent. */
export function moonFace(phase: typeof phases[number], x: number, y: number) {
  if (phase === 'Neu' && x === 0 && y === 3) return Block.Air
  if (phase === 'Halb' && x > 0) return Block.BasaltBricks
  return Block.Marble
}

/** True on the crescent wall and outside the south opening. */
export function onCrescent(x: number, z: number, radius: number) {
  const distance = Math.hypot(x, z)
  if (distance < radius - .7 || distance > radius + .35) return false
  return !(z >= radius - 1 && Math.abs(x) <= 1)
}

export default definePrefab({
  lore: { stories: [
    'Die Mondwartin schickte ihre Tabellen mit der letzten Fähre hinab. Einmal blieb die Fähre aus. Die Kinder im Tal sahen ihr Licht und ruderten selbst hinauf.',
  ] },
  id: 'observatory-5', name: 'Mondwarte', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 6, length: 9, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const ring = p.appearance('Sichel', radii)
  const phase = p.appearance('Phase', phases)
  const rock = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const radius = moonRadius(ring)
  const stone = moonStone(rock)
  p.foundation(radius, radius + 1, p.palette.stone, -1)
  p.box(-radius, 1, -radius, radius, 5, radius + 1, Block.Air)
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (Math.hypot(x, z) <= radius) p.cell(x, 0, z, Block.MarbleTiles)
    if (!onCrescent(x, z, radius)) continue
    p.box(x, 1, z, x, 3, z, stone)
  }
  for (const x of [-1, 0, 1]) for (const y of [2, 3, 4]) {
    p.cell(x, y, -radius, moonFace(phase, x, y))
  }
  if (phase === 'Voll') p.cell(0, 5, -radius, Block.QuartzLantern)
  p.box(-1, 1, 0, 1, 3, radius + 1, Block.Air)
  p.cell(-1, 1, 0, stone)
  p.cell(-1, 2, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, radius, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, radius + 1, 1, 0, radius + 1, stone)
  approach(p, radius + 2)
  p.treasure(1, 1, 1, [
    { id: Item.SilverIngot, count: ring === 'Gross' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', radius * 2 + 1)
  p.describe('Hoflänge', radius * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', radius)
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
