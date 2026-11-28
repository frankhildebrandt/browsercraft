import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const counts = [3, 4, 5] as const
const stones = ['Kalk', 'Granit', 'Schiefer'] as const
const waves = ['Niedrig', 'Hoch', 'Doppelt'] as const

/** Window columns. The end jambs stay solid. */
export function windowXs(count: typeof counts[number]) {
  const xs: number[] = []
  for (let x = 1 - count; x <= count - 1; x += 2) xs.push(x)
  return xs
}

export function wallHalf(count: typeof counts[number]) {
  return count + 1
}

export function windowStone(name: typeof stones[number]) {
  if (name === 'Granit') return Block.GraniteAshlar
  if (name === 'Schiefer') return Block.SlateAshlar
  return Block.TideLimestone
}

/** Top stone course of the screen. The slate coping sits one above it. */
export function screenTop(wave: typeof waves[number]) {
  return wave === 'Niedrig' ? 4 : 6
}

export default definePrefab({
  lore: { stories: [
    'Durch das Wellenfenster sah ein Maler immer nur einen schmalen Streifen Meer. Nach einem Jahr hing in seiner Hütte ein ganzer Sturm aus hundert kleinen Streifen.',
  ] },
  id: 'shore-arch-4', name: 'Wellenfenster', family: 'shore-arch', site: 'shore',
  profile: { width: 7, length: 4, height: 9, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Fenster', counts)
  const rock = p.appearance('Stein', stones)
  const wave = p.appearance('Welle', waves)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = wallHalf(count)
  const stone = windowStone(rock)
  const top = screenTop(wave)
  p.foundation(half, 3, p.palette.stone, -1)
  p.box(-half, 0, 1, half, 0, 3, Block.SlateAshlar)
  p.box(-half, 0, -1, half, 0, -1, Block.Water)
  p.box(-half, 1, 0, half, top, 0, stone)
  for (const x of windowXs(count)) {
    if (wave !== 'Hoch') p.box(x, 1, 0, x, 2, 0, Block.Air)
    if (wave !== 'Niedrig') p.box(x, 4, 0, x, 5, 0, Block.Air)
  }
  p.box(-half, top + 1, 0, half, top + 1, 0, Block.SlateRoof)
  p.box(-half, 1, 2, half, 3, 2, Block.Air)
  p.cell(0, top + 1, 0, Block.QuartzLantern)
  p.cell(-half, top + 2, 0, Block.GlowMoss)
  if (sealed) p.cell(-half, 1, 2, Block.OakGate + p.rotation % 2)
  approach(p, 3, 0, half)
  p.treasure(0, 1, 3, [
    { id: Item.Glass, count },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(0, 2, 3, Block.FreightCrate)

  p.describe('Hofbreite', half * 2 + 1)
  p.describe('Hoflänge', 5)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', -half)
  p.describe('TürY', 1)
  p.describe('TürZ', 2)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 2)
  p.describe('KistenX', 0)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 3)
  p.describe('MoosX', -half)
  p.describe('MoosY', top + 2)
  p.describe('MoosZ', 0)
})
