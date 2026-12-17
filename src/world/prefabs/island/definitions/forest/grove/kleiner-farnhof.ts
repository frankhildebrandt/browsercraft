import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const beds = ['Dicht', 'Lückig', 'Rand'] as const
const rims = ['Offen', 'Moosschwelle', 'Granitrand'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.Duskberries, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Den Farnhof entdeckte eine Heilerin, als ihr Verbandkorb einen Hang hinabrollte. Er blieb zwischen weichen Wedeln stehen. Am Ende füllte sie ihn dort öfter als in ihrem Garten.',
  ] },
  id: 'grove-3', name: 'Kleiner Farnhof', family: 'grove', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Hofmaß', spans)
  const bed = p.appearance('Beet', beds)
  const rim = p.appearance('Einfassung', rims)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.MossCobble)
  for (let z = -l + 1; z <= l - 1; z++) {
    const planted = bed === 'Dicht' || (bed === 'Lückig' && z % 2 === 0) || (bed === 'Rand' && Math.abs(z) === l - 1)
    if (planted) for (const side of [-2, 2]) {
      p.post(side, 0, z, Block.MossCobble)
      p.cell(side, 1, z, Block.BogFern)
    }
    if (rim === 'Offen') continue
    for (const side of [-3, 3]) {
      p.cell(side, 0, z, rim === 'Moosschwelle' ? Block.MossCobble : Block.Granite)
      if (rim === 'Granitrand') p.cell(side, 1, z, Block.Granite)
    }
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (const x of [-1, 1]) {
    p.box(x, 1, 0, x, 3, 0, Block.MossCobble)
    p.box(x, 3, -1, x, 3, 1, Block.Leaves)
    p.cell(x, 4, 0, Block.BogFern)
  }
  p.box(-1, 3, 0, 1, 3, 0, Block.RootWicker)
  for (const z of [-2, 2]) p.cell(-1, 1, z, Block.StoneHalf)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, Block.MossCobble)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, 0)
  p.describePoint('Stand', 0, 1, -l)
  p.describePoint('Kisten', 1, 1, -l)
})
