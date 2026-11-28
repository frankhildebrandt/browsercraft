import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const depths = ['Kurz', 'Mittel', 'Lang'] as const
const posts = ['Zwei', 'Vier', 'Sechs'] as const
const woods = ['Holz', 'Stein', 'Granit'] as const

/** The mouth stays narrow so the rope posts stand outside the walk. */
export const mouthHalf = 2

/** How far the mouth runs into the slope. */
export function mouthLength(name: typeof depths[number]) {
  if (name === 'Lang') return 5
  if (name === 'Mittel') return 4
  return 3
}

export function postBlock(name: typeof woods[number], stone: number, beam: number) {
  if (name === 'Granit') return Block.GraniteAshlar
  if (name === 'Stein') return stone
  return beam
}

/** Rows of rope posts, all clear of the center walk. */
export function postRows(name: typeof posts[number], door: number) {
  const rows = [door + 1]
  if (name !== 'Zwei') rows.push(door + 3)
  if (name === 'Sechs') rows.push(door - 1)
  return rows
}

export default definePrefab({
  lore: { stories: [
    'Die Frau am Seilpfosten kannte das Gewicht jedes Förderkorbs am Handgelenk. Einmal zog sie ohne Signal. Ein erschöpfter Bergmann war in den leeren Korb geklettert und eingeschlafen.',
  ] },
  id: 'mine-3', name: 'Mundloch mit Seilpfosten', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 5, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const depth = p.appearance('Tiefe', depths)
  const count = p.appearance('Pfosten', posts)
  const wood = p.appearance('Pfostenart', woods)
  const sealed = p.appearance('Verschluss', ['Offen', 'Brettertor']) === 'Brettertor'
  const l = mouthLength(depth)
  const w = mouthHalf
  const { stone, beam } = p.palette
  const post = postBlock(wood, stone, beam)
  p.foundation(w, l + 1, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  for (const x of [-w, w]) p.box(x, 1, -l, x, 3, l, stone)
  p.box(-w, 1, -l, w, 3, -l, stone)
  p.box(-(w - 1), 3, 1 - l, w - 1, 3, l, stone)
  p.box(-(w - 1), 1, 1 - l, w - 1, 2, l - 1, Block.Air)
  p.box(-1, 1, l, 1, 2, l, Block.Air)
  for (const z of postRows(count, l)) for (const x of [-3, 3]) {
    p.box(x, 1, z, x, 5, z, post)
    p.cell(x, 3, z, Block.RopeCoil)
    p.cell(x, 6, z, Block.RopeCoil)
  }
  for (const x of [-3, 3]) p.cell(x, 1, l, Block.RopeCoil)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, l + 1, 1, 0, l + 1, stone)
  p.box(-1, 1, l + 1, 1, 3, l + 1, Block.Air)
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  approach(p, l + 2)
  p.treasure(1, 1, -1, [
    { id: Item.SilverIngot, count: count === 'Sechs' ? 3 : count === 'Vier' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -1, Block.FreightCrate)

  p.describe('Hofbreite', 5)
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
