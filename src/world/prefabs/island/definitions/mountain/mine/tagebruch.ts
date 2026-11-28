import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const rings = ['Eine', 'Zwei', 'Drei'] as const
const stones = ['Granit', 'Basalt', 'Kalk'] as const
const soles = ['Trocken', 'Nass', 'Erz'] as const

/** Dressed stone for one ring of the open pit. */
export function benchBlock(name: typeof stones[number]) {
  if (name === 'Basalt') return Block.BasaltBricks
  if (name === 'Kalk') return Block.LimestoneAshlar
  return Block.GraniteAshlar
}

export default definePrefab({
  lore: { stories: [
    'Der Boden brach ein, als alle beim Essen saßen. Eine Köchin hatte den Eintopf an diesem Tag zu früh aufgesetzt. Nie wieder schimpfte jemand über ihre unzuverlässige Uhr.',
  ] },
  id: 'mine-6', name: 'Tagebruch', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 5, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const ring = p.appearance('Bänke', rings)
  const rock = p.appearance('Stein', stones)
  const sole = p.appearance('Sohle', soles)
  const sealed = p.appearance('Verschluss', ['Offen', 'Brettertor']) === 'Brettertor'
  const l = 4
  const { stone } = p.palette
  const bench = benchBlock(rock)
  p.foundation(4, l + 1, stone, -1)
  p.box(-4, 0, -l, 4, 0, l, stone)
  p.box(-1, 1, 1 - l, 1, 4, l, Block.Air)
  for (let z = -l; z <= l; z++) for (const x of [-2, 2]) p.cell(x, 1, z, bench)
  p.box(-1, 1, -l, 1, 2, -l, bench)
  if (ring !== 'Eine') for (let z = -l; z <= l; z++) for (const x of [-3, 3]) {
    p.cell(x, 1, z, bench)
    p.cell(x, 2, z, bench)
  }
  if (ring === 'Drei') for (let z = -l; z <= l; z++) for (const x of [-4, 4]) {
    for (let y = 1; y <= 3; y++) p.cell(x, y, z, bench)
  }
  if (sole === 'Erz') {
    p.cell(0, 2, -l, Block.IronOre)
    p.cell(-1, 1, -l, Block.IronOre)
  }
  if (sole === 'Nass') {
    p.cell(2, 0, 0, Block.Water)
    p.cell(2, 1, 0, Block.Air)
  }
  p.cell(1, 2, 1, Block.GlowMoss)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, l + 1, 1, 0, l + 1, stone)
  p.box(-1, 1, l + 1, 1, 3, l + 1, Block.Air)
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  approach(p, l + 2)
  p.treasure(1, 1, -1, [
    { id: Item.IronIngot, count: sole === 'Erz' ? 3 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -1, Block.FreightCrate)

  p.describe('Hofbreite', ring === 'Drei' ? 9 : ring === 'Zwei' ? 7 : 5)
  p.describe('Hoflänge', l * 2 + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', l)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -1)
})
