import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandBed } from '../../../parts/wet-woodland-bed'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const heights = ['Niedrig', 'Bogen'] as const
const forms = ['Ein Bogen', 'Doppelbogen', 'Wurzelkorb'] as const
const beds = ['Wasserlauf', 'Kiesrinne', 'Moosbett'] as const

/** Stack the root-bridge cache so later root goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Item.MistBerries, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, y + 1, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Eine Wurzel hob den alten Steg aus seinen Zapfen. Die Zimmerin folgte ihrer Krümmung mit dem neuen Bogen. Seither wächst der Baum mit, statt die Brücke auseinanderzudrücken.',
  ] },
  id: 'bridge-7', name: 'Wurzelviadukt', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const span = p.appearance('Steglänge', spans)
  const height = p.appearance('Höhe', heights)
  const form = p.appearance('Bogen', forms)
  const bed = p.appearance('Bachbett', beds)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const deck = height === 'Niedrig' ? 1 : 2
  const l = (span - 1) / 2
  const w = 1
  const walk = deck + 1
  const lining = bed === 'Moosbett' ? Block.MossCobble : bed === 'Kiesrinne' ? Block.FjordShingle : Block.Mud
  const arches = form === 'Ein Bogen' ? [0] : form === 'Doppelbogen' ? [-2, 2] : []

  p.place(woodlandBed, [0, 0, 0], { halfWidth: 2, halfLength: 2, lining, wet: bed === 'Wasserlauf' })
  p.place(woodlandPlanks, [0, deck, 0], {
    halfWidth: w, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (let x = -w; x <= w; x++) p.cell(x, deck, z, Block.RootWicker)
  const rootAt = (z: number) => {
    for (const side of [-1, 1] as const) {
      const x = side * (w + 1)
      p.post(x, deck, z, Block.RootWicker)
      p.cell(x, walk, z, Block.RootWicker)
      p.cell(x, walk + 1, z, Block.RootWicker)
    }
    p.cell(0, walk + 2, z, Block.RootWicker)
  }
  if (form === 'Wurzelkorb') {
    for (let z = 1 - l; z < l; z++) rootAt(z)
  } else for (const z of arches) rootAt(z)
  if (sealed) p.cell(0, walk, 0, Block.OakGate + p.rotation % 2)
  p.post(4, 0, 2, Block.RootWicker)
  p.cell(4, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, walk, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('LaufY', walk)
  p.describe('Räume', form === 'Ein Bogen' ? 1 : 2)
  p.describe('TürX', 0)
  p.describe('TürY', walk)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', walk)
  p.describe('StandZ', -l)
  p.describe('KistenX', 1)
  p.describe('KistenY', walk)
  p.describe('KistenZ', -l)
})
