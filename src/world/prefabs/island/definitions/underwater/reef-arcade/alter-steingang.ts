import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const bays = [1, 2, 3] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const growths = ['Kahl', 'Tang', 'Moos'] as const

/** Arch stations along the passage. The walk stays on x = 0. */
export function passageZs(count: typeof bays[number]) {
  if (count === 1) return [0]
  if (count === 2) return [-2, 2]
  return [-2, 0, 2]
}

export function passageStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export default definePrefab({
  lore: { stories: [
    'Im alten Steingang verlor eine Taucherin ihre Lampe. Sie fand hinaus, indem sie die glatte Seite der abgetretenen Stufen unter den Fingern behielt.',
  ] },
  id: 'reef-arcade-3', name: 'Alter Steingang', family: 'reef-arcade', site: 'reef',
  profile: { width: 3, length: 6, height: 6, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Bögen', bays)
  const rock = p.appearance('Stein', stones)
  const growth = p.appearance('Bewuchs', growths)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = passageStone(rock)
  const zs = passageZs(count)
  p.foundation(2, 4, p.palette.stone, -1)
  p.box(-2, 0, -4, 2, 0, 4, Block.Sand)
  for (const z of zs) {
    p.box(-2, 1, z, -2, 3, z, stone)
    p.box(2, 1, z, 2, 3, z, stone)
    p.box(-2, 4, z, 2, 4, z, Block.SlateRoof)
  }
  if (growth === 'Tang') for (const z of zs) p.cell(2, 4, z, Block.RibbonKelp)
  if (growth === 'Moos') for (const z of zs) p.cell(-2, 3, z, Block.GlowMoss)
  p.box(0, 1, -4, 0, 3, 4, Block.Air)
  p.cell(-2, 5, zs[0], Block.GlowMoss)
  p.cell(3, 1, 0, Block.Water)
  if (sealed) p.cell(0, 1, -4, Block.OakGate + p.rotation % 2)
  approach(p, 5)
  p.treasure(1, 1, 1, [
    { id: Item.SilverIngot, count },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 5)
  p.describe('Hoflänge', 9)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -4)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', -2)
  p.describe('MoosY', growth === 'Moos' ? 3 : 5)
  p.describe('MoosZ', zs[0])
})
