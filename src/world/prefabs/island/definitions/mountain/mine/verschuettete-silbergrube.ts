import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const depths = ['Kurz', 'Mittel'] as const
const burials = ['Rand', 'Halb', 'Stirn'] as const
const veins = ['Ader', 'Nest', 'Spiegel'] as const

/** How far the buried gallery runs into the slope. */
export function buryLength(name: typeof depths[number]) { return name === 'Mittel' ? 4 : 3 }

export default definePrefab({
  lore: { stories: [
    'Auf der verschütteten Grube hörte ein Mädchen beim Springen einen hohlen Ton. Die Retter gruben genau dort. Der eingeschlossene Mann schenkte ihr später seinen winzigen Silberlöffel.',
  ] },
  id: 'mine-7', name: 'Verschüttete Silbergrube', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 5, length: 8, height: 6, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const depth = p.appearance('Tiefe', depths)
  const burial = p.appearance('Verschüttung', burials)
  const vein = p.appearance('Silber', veins)
  const sealed = p.appearance('Verschluss', ['Offen', 'Brettertor']) === 'Brettertor'
  const l = buryLength(depth)
  const w = 2
  const { stone } = p.palette
  p.foundation(w, l + 1, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  for (const x of [-w, w]) p.box(x, 1, -l, x, 3, l, stone)
  p.box(-w, 1, -l, w, 2, -l, stone)
  p.box(-(w - 1), 3, 1 - l, w - 1, 3, l, stone)
  p.box(-(w - 1), 1, 1 - l, w - 1, 2, l - 1, Block.Air)
  p.box(-1, 1, l, 1, 2, l, Block.Air)
  if (burial === 'Stirn') for (const x of [-1, 0, 1]) {
    p.cell(x, 1, -l, Block.MossCobble)
    p.cell(x, 2, -l, Block.MossCobble)
  }
  for (const x of vein === 'Spiegel' ? [-1, 0, 1] : [0]) p.cell(x, 2, -l, Block.SilverOre)
  if (vein === 'Nest') {
    p.cell(-1, 2, -l, Block.SilverOre)
    p.cell(0, 1, -l, Block.SilverOre)
  }
  p.cell(w + 1, 1, l, Block.MossCobble)
  p.cell(w + 1, 1, l - 1, Block.StoneHalf)
  p.cell(w + 1, 1, l + 1, Block.MossCobble)
  p.cell(w + 2, 1, l, Block.SilverOre)
  if (burial !== 'Rand') {
    p.cell(-1, 1, 0, Block.StoneHalf)
    p.cell(-1, 2, 1, Block.Deadwood)
  }
  if (burial === 'Stirn') {
    p.cell(w + 1, 2, l, Block.MossCobble)
    p.cell(w + 2, 2, l, Block.MossCobble)
  }
  if (vein === 'Spiegel') p.cell(w + 2, 2, l, Block.SilverOre)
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
    { id: Item.SilverIngot, count: vein === 'Spiegel' ? 3 : vein === 'Nest' ? 2 : 1 },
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
