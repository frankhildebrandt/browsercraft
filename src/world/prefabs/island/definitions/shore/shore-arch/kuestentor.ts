import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const wings = ['Kurz', 'Mittel', 'Lang'] as const
const stones = ['Kalk', 'Granit', 'Ziegel'] as const
const beacons = ['Offen', 'Laterne', 'Feuer'] as const

/** How far the seawall runs to either side of the gate. */
export function wingHalf(name: typeof wings[number]) {
  if (name === 'Lang') return 8
  if (name === 'Mittel') return 6
  return 4
}

export function gateStone(name: typeof stones[number]) {
  if (name === 'Granit') return Block.GraniteAshlar
  if (name === 'Ziegel') return Block.FlemishBrick
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Beim Küstentor wurden früher die heimkehrenden Schiffe gezählt. Eine Frau führte neben jedem Strich fünf kleine Punkte. Sie zählte die Menschen, auf die es ihr ankam.',
  ] },
  id: 'shore-arch-8', name: 'Küstentor', family: 'shore-arch', site: 'shore',
  profile: { width: 9, length: 5, height: 8, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const wing = p.appearance('Flügel', wings)
  const rock = p.appearance('Stein', stones)
  const beacon = p.appearance('Bake', beacons)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const half = wingHalf(wing)
  const stone = gateStone(rock)
  p.foundation(half, 4, p.palette.stone, -1)
  p.box(-1, 0, -1, 1, 0, 4, Block.SlateAshlar)
  p.box(-half, 0, -2, half, 0, -2, Block.Water)
  p.box(-half, 1, 0, half, 4, 1, stone)
  p.box(-1, 1, 0, 1, 3, 1, Block.Air)
  p.box(0, 1, -1, 0, 3, 4, Block.Air)
  p.box(-half, 5, 0, half, 5, 1, Block.SlateRoof)
  for (let x = -half; x <= half; x++) if (Math.abs(x) >= 2 && x % 2 === 0) p.cell(x, 6, 0, stone)
  if (beacon === 'Laterne') p.cell(0, 5, 0, Block.QuartzLantern)
  if (beacon === 'Feuer') p.cell(half, 7, 0, Block.SeaBeacon)
  p.cell(-half, 6, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, -1, Block.OakGate + p.rotation % 2)
  approach(p, 5)
  p.treasure(1, 1, 3, [
    { id: Item.TinIngot, count: half / 2 - 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 3, Block.FreightCrate)

  p.describe('Hofbreite', half * 2 + 1)
  p.describe('Hoflänge', 7)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -1)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 3)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 3)
  p.describe('MoosX', -half)
  p.describe('MoosY', 6)
  p.describe('MoosZ', 0)
})
