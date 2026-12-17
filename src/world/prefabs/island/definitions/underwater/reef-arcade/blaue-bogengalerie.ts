import { Block, Item } from '../../../../../block-ids'
import { diveAccess, drownedGate } from '../../../parts/drowned-portico'
import { definePrefab } from '../../../prefab-design'

const counts = [2, 3, 4] as const
const stones = ['Kalk', 'Basalt', 'Marmor'] as const
const colors = ['Violett', 'Grün', 'Bernstein'] as const

/** Arch stations. The walk stays on x = 0. */
export function galleryZs(count: typeof counts[number]) {
  if (count === 2) return [-2, 2]
  if (count === 3) return [-2, 0, 2]
  return [-3, -1, 1, 3]
}

export function galleryStone(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Marmor') return Block.MarbleTiles
  return Block.TideLimestone
}

export function galleryGlass(name: typeof colors[number]) {
  if (name === 'Grün') return Block.RootGreenGlass
  if (name === 'Bernstein') return Block.RootAmberGlass
  return Block.RootVioletGlass
}

export default definePrefab({
  lore: { stories: [
    'Die blaue Galerie färbte das Gesicht der Taucher so fremd, dass ein Mädchen seinen Vater erst an seinem schiefen Lächeln erkannte. Es lächelte zurück und fasste wieder Mut.',
  ] },
  id: 'reef-arcade-6', name: 'Blaue Bogengalerie', family: 'reef-arcade', site: 'reef',
  profile: { width: 4, length: 6, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Bögen', counts)
  const rock = p.appearance('Rahmen', stones)
  const color = p.appearance('Glas', colors)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = galleryStone(rock)
  const glass = galleryGlass(color)
  const zs = galleryZs(count)
  p.foundation(2, 4, p.palette.stone, -1)
  p.box(-2, 0, -4, 2, 0, 4, Block.Sand)
  for (const z of zs) {
    p.box(-2, 1, z, -2, 3, z, stone)
    p.box(2, 1, z, 2, 3, z, stone)
    p.cell(-2, 2, z, glass)
    p.cell(2, 2, z, glass)
    p.box(-2, 4, z, 2, 4, z, Block.SlateRoof)
  }
  p.box(0, 1, -4, 0, 3, 4, Block.Water)
  p.glowMoss(-2, 5, zs[0])
  p.cell(3, 1, 0, Block.Water)
  if (sealed) drownedGate(p, -4)
  diveAccess(p, 5)
  p.treasure(1, 1, 1, [
    { id: Item.Glass, count },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 1, 2, Block.RopeCoil)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', 9)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, -4)
  p.describePoint('Stand', 0, 1, 1)
  p.describePoint('Kisten', 1, 1, 1)
})
