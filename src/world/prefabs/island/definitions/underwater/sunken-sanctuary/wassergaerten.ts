import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const counts = [2, 3, 4] as const
const stones = ['Kalk', 'Travertin', 'Basalt'] as const
const plants = ['Tang', 'Stern', 'Laterne'] as const
const waters = ['Trocken', 'Nass', 'Feucht'] as const

/** Bed ranks on both sides of the path. The walk stays on x = 0. */
export function bedZs(count: typeof counts[number]) {
  if (count === 2) return [-2, 2]
  if (count === 3) return [-2, 0, 2]
  return [-3, -1, 1, 3]
}

export function bedStone(name: typeof stones[number]) {
  if (name === 'Travertin') return Block.Travertine
  if (name === 'Basalt') return Block.BasaltBricks
  return Block.TideLimestone
}

export function bedPlant(name: typeof plants[number]) {
  if (name === 'Stern') return Block.Starwort
  if (name === 'Laterne') return Block.Lanternweed
  return Block.RibbonKelp
}

export default definePrefab({
  lore: { stories: [
    'In den Wassergärten schlief das Saatgut in einem verschlossenen Tongefäß. Der erste Taucher öffnete es an Land. Von hundert Körnern keimte eines, und das genügte für das nächste Jahr.',
  ] },
  id: 'sunken-sanctuary-6', name: 'Wassergärten', family: 'sunken-sanctuary', site: 'reef',
  profile: { width: 4, length: 6, height: 4, groundProbeReach: 8, maxGroundRelief: 10, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const count = p.appearance('Beete', counts)
  const rock = p.appearance('Stein', stones)
  const plantName = p.appearance('Pflanze', plants)
  const water = p.appearance('Nässe', waters)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const stone = bedStone(rock)
  const plant = bedPlant(plantName)
  const zs = bedZs(count)
  p.foundation(3, 4, p.palette.stone, -1)
  p.box(-3, 0, -4, 3, 0, 4, Block.Sand)
  for (const z of zs) for (const x of [-2, 2]) {
    p.cell(x < 0 ? x - 1 : x + 1, 1, z, stone)
    if (water === 'Nass') p.cell(x, 0, z, Block.Water)
    p.cell(x, 1, z, plant)
    if (water === 'Feucht') p.cell(x, 2, z, Block.GlowMoss)
  }
  p.box(0, 1, -4, 0, 3, 4, Block.Air)
  p.cell(-3, 2, zs[0], Block.GlowMoss)
  p.cell(4, 1, 0, Block.Water)
  if (sealed) p.cell(0, 1, -4, Block.OakGate + p.rotation % 2)
  approach(p, 5)
  p.treasure(1, 1, 1, [
    { id: Item.HarborOats, count: count - 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 1, Block.FreightCrate)

  p.describe('Hofbreite', 7)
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
  p.describe('MoosX', water === 'Feucht' ? 2 : -3)
  p.describe('MoosY', water === 'Feucht' ? 2 : 2)
  p.describe('MoosZ', water === 'Feucht' ? zs[0] : zs[0])
})
