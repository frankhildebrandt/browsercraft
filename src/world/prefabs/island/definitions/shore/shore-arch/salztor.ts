import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const chambers = [1, 2] as const
const stones = ['Kalk', 'Sandstein', 'Basalt'] as const
const basins = ['Trocken', 'Salz', 'Nass'] as const

/** Gate frames across the basin. The quay walk stays at x = 2. */
export function lockZs(count: typeof chambers[number]) {
  return count === 2 ? [0, 2] : [2]
}

export function lockStone(name: typeof stones[number]) {
  if (name === 'Sandstein') return Block.SandstoneAshlar
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export function basinFloor(name: typeof basins[number]) {
  if (name === 'Nass') return Block.Water
  if (name === 'Salz') return Block.SaltCrust
  return Block.SlateAshlar
}

export default definePrefab({
  lore: { stories: [
    'Die weiße Kruste am Tor löste sich unter dem Regen. Ein Salzträger hatte darunter die Namen seiner Reisegefährten hinterlassen. Die Heimkehrer erkannten die Schrift.',
  ] },
  id: 'shore-arch-1', name: 'Salztor', family: 'shore-arch', site: 'shore',
  profile: { width: 4, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Kammern', chambers)
  const rock = p.appearance('Stein', stones)
  const basin = p.appearance('Becken', basins)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = lockStone(rock)
  const floor = basinFloor(basin)
  p.foundation(3, 4, p.palette.stone, -1)
  p.box(2, 0, -1, 3, 0, 4, Block.SlateAshlar)
  p.box(-1, 0, 0, 1, 0, 2, floor)
  p.box(-2, 1, -1, -2, 4, 3, stone)
  for (const z of lockZs(count)) {
    p.box(1, 1, z, 1, 3, z, stone)
    p.box(-2, 4, z, 1, 4, z, stone)
  }
  p.box(-2, 2, 0, -2, 2, 2, Block.SaltCrust)
  p.cell(1, 1, 1, Block.SalternValve)
  p.box(2, 1, -1, 2, 3, 4, Block.Air)
  p.cell(3, 2, 4, Block.SaltLantern)
  if (sealed) p.cell(2, 1, -1, Block.OakGate + p.rotation % 2)
  p.cell(-2, 5, 2, Block.GlowMoss)
  approach(p, 4, 0, 2)
  p.treasure(3, 1, 2, [
    { id: Item.Saltbeans, count },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(3, 2, 2, Block.FreightCrate)

  p.describe('Hofbreite', 6)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 2)
  p.describe('TürY', 1)
  p.describe('TürZ', -1)
  p.describe('StandX', 2)
  p.describe('StandY', 1)
  p.describe('StandZ', 2)
  p.describe('KistenX', 3)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 2)
  p.describe('MoosX', -2)
  p.describe('MoosY', 5)
  p.describe('MoosZ', 2)
})
