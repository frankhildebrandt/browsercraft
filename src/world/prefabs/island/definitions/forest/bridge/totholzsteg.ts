import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandBed } from '../../../parts/wet-woodland-bed'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const forms = ['Ein Stamm', 'Zwei Stämme', 'Verstreut'] as const
const states = ['Frisch', 'Bemoost', 'Zerfallen'] as const
const beds = ['Wasserlauf', 'Kiesrinne', 'Moosbett'] as const

/** Stack the deadwood cache so later forest finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.RootTotem, count: 1 },
    { id: Block.Driftwood, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Am toten Stamm hielten die Leute lange nur einen Ast als Geländer. Als er brach, pflanzten sie daneben einen Setzling. Heute trägt der lebende Baum die müden Hände.',
  ] },
  id: 'bridge-1', name: 'Totholzsteg', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Steglänge', spans)
  const form = p.appearance('Lage', forms)
  const state = p.appearance('Zustand', states)
  const bed = p.appearance('Bachbett', beds)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const lining = bed === 'Moosbett' ? Block.MossCobble : bed === 'Kiesrinne' ? Block.FjordShingle : Block.Mud

  p.place(woodlandBed, [0, 0, 0], { halfWidth: 2, halfLength: 2, lining, wet: bed === 'Wasserlauf' })
  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) >= 2, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.Driftwood)
  if (form !== 'Zwei Stämme') for (let z = -l; z <= l; z++) for (const x of [-1, 1]) {
    if (x === 1 && z === -l) continue
    if (form === 'Verstreut' && z % 2 === 0) continue
    p.cell(x, 0, z, Block.Air)
  }
  if (state === 'Zerfallen') for (const z of [2, -2]) for (const x of [-1, 1]) {
    if (x === 1 && z === -l) continue
    p.cell(x, 0, z, Block.Air)
  }
  p.cell(-2, 0, 1, Block.Driftwood)
  p.cell(2, 0, -1, Block.Driftwood)
  if (state === 'Bemoost') {
    p.cell(-2, 1, 1, Block.ShelfFungus)
    p.cell(2, 0, 1, Block.MossCobble)
  }
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(3, 0, 2, p.palette.beam)
  p.cell(3, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', form === 'Ein Stamm' ? 1 : 2)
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
