import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const heights = ['Untere Krone', 'Krone', 'Wipfel'] as const
const crowns = ['Laubtunnel', 'Offene Krone', 'Herbstkrone'] as const
const widths = ['Schmal', 'Breit'] as const

/** Stack the crown-walk cache so later canopy goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, y: number, z: number) {
  p.treasure(x, y, z, [
    { id: Item.CloudHaws, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, y + 1, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Die letzte Planke zwischen den Kronen legten zwei Schwestern von verschiedenen Seiten auf. Sie konnten sich nicht sehen, aber jede hörte die andere bis drei zählen.',
  ] },
  id: 'bridge-8', name: 'Kronensteg', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 8, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const span = p.appearance('Steglänge', spans)
  const height = p.appearance('Höhe', heights)
  const crown = p.appearance('Krone', crowns)
  const width = p.appearance('Stegbreite', widths)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const deck = height === 'Untere Krone' ? 3 : height === 'Krone' ? 4 : 5
  const l = (span - 1) / 2
  const w = width === 'Breit' ? 2 : 1
  const walk = deck + 1
  const leaves = crown === 'Herbstkrone' ? Block.AutumnLeaves : Block.Leaves
  const { beam } = p.palette

  p.place(woodlandPlanks, [0, deck, 0], {
    halfWidth: w, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0,
    rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const side of [-1, 1] as const) {
    const x = side * (w + 1)
    if (z % 3 === 0 || Math.abs(z) === l) {
      p.post(x, deck, z, beam)
      p.cell(x, walk, z, beam)
      p.lantern(x, walk + 1, z)
    }
    if (crown !== 'Offene Krone' && !(crown === 'Herbstkrone' && z === 0)) p.cell(0, walk + 2, z, leaves)
    if (crown === 'Laubtunnel' && Math.abs(z) < l) p.cell(x, walk, z, leaves)
  }
  if (sealed) p.cell(0, walk, 0, Block.OakGate + p.rotation % 2)
  p.post(3, 0, 2, beam)
  p.cell(3, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, walk, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('LaufY', walk)
  p.describe('Räume', crown === 'Offene Krone' ? 1 : 2)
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
