import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const beds = ['Dicht', 'Lückig', 'Rand'] as const
const rims = ['Offen', 'Moosschwelle', 'Granitrand'] as const

/** Stack the fern-court cache so later shade finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.Duskberries, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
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
      p.cell(side, 0, z, Block.MossCobble)
      p.cell(side, 1, z, Block.BogFern)
    }
    if (rim === 'Offen') continue
    for (const side of [-3, 3]) {
      p.cell(side, 0, z, rim === 'Moosschwelle' ? Block.MossCobble : Block.Granite)
      if (rim === 'Granitrand') p.cell(side, 1, z, Block.Granite)
    }
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, Block.MossCobble)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', -l)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -l)
})
