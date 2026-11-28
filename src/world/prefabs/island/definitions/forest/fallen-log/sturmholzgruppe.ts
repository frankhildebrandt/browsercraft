import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const layouts = ['Fächer', 'Parallel', 'Kreuz'] as const
const states = ['Frisch', 'Bemoost', 'Zersplittert'] as const

/** Stack the blowdown cache so later storm finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.Windgrain, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: Block.Driftwood, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Drei Stämme fielen gegen denselben Fels. Eine Familie schlüpfte dazwischen und wartete den Rest des Sturms im Trockenen ab. Erst im Frühling baute sie wieder ein richtiges Dach.',
  ] },
  id: 'fallen-log-8', name: 'Sturmholzgruppe', family: 'fallen-log', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const span = p.appearance('Gruppenlänge', spans)
  const layout = p.appearance('Lage', layouts)
  const state = p.appearance('Zustand', states)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const bark = Block.Deadwood + p.rotation % 2

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, bark)

  const sideLog = (x: number, z: number) => {
    if (x === 0 || (state === 'Zersplittert' && z % 3 === 0)) return
    p.cell(x, 0, z, bark)
    if (state === 'Bemoost' && z % 2 === 0) p.cell(x, 1, z, Block.MossCobble)
  }
  if (layout === 'Parallel') {
    for (let z = -l; z <= l; z++) for (const x of [-3, 3]) sideLog(x, z)
  } else if (layout === 'Fächer') {
    for (let z = -l; z <= l; z++) {
      const inward = Math.round(((z + l) / (2 * l)) * 2)
      for (const side of [-1, 1]) sideLog(side * Math.max(2, 4 - inward), z)
    }
  } else {
    for (let z = -l; z <= l; z++) sideLog(3, z)
    for (let x = -3; x <= 3; x++) if (x !== 0) {
      p.cell(x, 0, 2, bark)
      p.cell(x, 1, 2, bark)
    }
  }
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, bark)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', layout === 'Parallel' ? 1 : 2)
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
