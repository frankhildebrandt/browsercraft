import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const heights = ['Niedrig', 'Mittel', 'Hoch'] as const
const widths = ['Schmal', 'Breit'] as const
const veins = ['Wenig', 'Band', 'Reich'] as const

/** How high the spoil stands beside the lane. */
export function heapRise(name: typeof heights[number]) {
  if (name === 'Hoch') return 3
  if (name === 'Mittel') return 2
  return 1
}

/** Waste rock, with copper on the courses the vein calls for. */
export function heapBlock(vein: typeof veins[number], y: number, z: number) {
  if (vein === 'Reich' && y <= 2) return Block.CopperOre
  if (vein === 'Band' && y === 1) return Block.CopperOre
  if (vein === 'Wenig' && y === 1 && z % 4 === 0) return Block.CopperOre
  return Block.MossCobble
}

export default definePrefab({
  lore: { stories: [
    'Die Lehrlinge durften die grüne Halde nach Feierabend durchsuchen. Eine fand dort den verlorenen Hammer ihres Großvaters. Den Hammer behielt sie, das Kupfer ließ sie liegen.',
    'Die Bergleute legten beim Einfahren je einen Kiesel in eine Schale. Erst wenn sie leer war, ging der Koch schlafen.',
  ] },
  id: 'mine-5', name: 'Kupferhalde', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 5, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const riseName = p.appearance('Höhe', heights)
  const span = p.appearance('Breite', widths)
  const vein = p.appearance('Erz', veins)
  const sealed = p.appearance('Verschluss', ['Offen', 'Brettertor']) === 'Brettertor'
  const rise = heapRise(riseName)
  const l = 4
  const { stone } = p.palette
  const outer = span === 'Breit' ? 3 : 2
  p.foundation(outer, l + 1, stone, -1)
  p.box(-outer, 0, -l, outer, 0, l, stone)
  p.box(-1, 1, -l, 1, 3, l, Block.Air)
  for (let z = -l; z <= l; z++) for (const x of span === 'Breit' ? [-3, -2, 2, 3] : [-2, 2]) {
    for (let y = 1; y <= rise; y++) p.cell(x, y, z, heapBlock(vein, y, z))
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
    { id: Item.CopperIngot, count: vein === 'Reich' ? 3 : vein === 'Band' ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -1, Block.FreightCrate)

  p.describe('Hofbreite', outer * 2 + 1)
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
