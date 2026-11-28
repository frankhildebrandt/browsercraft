import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandBed } from '../../../parts/wet-woodland-bed'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const breaks = ['Eine Lücke', 'Zwei Lücken', 'Randbruch'] as const
const keeps = ['Links', 'Rechts'] as const
const beds = ['Wasserlauf', 'Kiesrinne', 'Moosbett'] as const

/** Stack the corduroy cache so later repair goods can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.RopeCoil, count: 1 },
    { id: Block.Driftwood, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Als der Damm brach, fingen sich die Knüppel in einer Weide. Die Fährfrau band sie dort zur ersten Notbrücke. Noch jahrelang nannten die Kinder diese Weide ihren Fährmann.',
  ] },
  id: 'bridge-3', name: 'Gebrochener Knüppeldamm', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const span = p.appearance('Dammlänge', spans)
  const gap = p.appearance('Bruch', breaks)
  const keep = p.appearance('Trittseite', keeps)
  const bed = p.appearance('Bachbett', beds)
  const soaked = p.appearance('Erhaltung', ['Trocken', 'Nass']) === 'Nass'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const side = keep === 'Links' ? -1 : 1
  const l = (span - 1) / 2
  const lining = bed === 'Moosbett' ? Block.MossCobble : bed === 'Kiesrinne' ? Block.FjordShingle : Block.Mud
  const { beam } = p.palette
  const gaps = gap === 'Zwei Lücken' ? [2, -2] : [2]
  const step = gap === 'Randbruch' ? 0 : side

  p.place(woodlandBed, [0, 0, 0], { halfWidth: 2, halfLength: 2, lining, wet: bed === 'Wasserlauf' })
  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) >= 2, rails: [], weathered: soaked,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, beam)
  if (gap === 'Randbruch') for (const z of gaps) p.cell(side, 0, z, Block.Air)
  else for (const z of gaps) p.cell(0, 0, z, Block.Air)
  for (const z of gaps) p.cell(step === 0 ? side * 2 : -side * 2, 0, z, Block.Driftwood)
  if (soaked) p.cell(-side, 0, 1, Block.MossCobble)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(3, 0, 1, beam)
  p.cell(3, 1, 1, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('TrittX', step)
  p.describe('Räume', gap === 'Eine Lücke' ? 1 : 2)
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
