import { Block } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { woodlandBed } from '../../../parts/wet-woodland-bed'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const widths = ['Schmal', 'Breit'] as const
const lamps = ['Mitte', 'Widerlager', 'Beide Ufer'] as const
const beds = ['Wasserlauf', 'Kiesrinne', 'Moosbett'] as const
const rails = ['Beidseitig', 'Einseitig'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Block.PaperLantern, count: 1 },
    { id: p.palette.food.item, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
  ])
}

export default definePrefab({
  lore: { stories: [
    'Eine der Laternen brannte immer etwas später. Ihr Wächter wartete jeden Abend auf das letzte Kind vom anderen Ufer, ehe er mit dem Anzünden begann.',
  ] },
  id: 'bridge-6', name: 'Brücke mit Laternen', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Steglänge', spans)
  const width = p.appearance('Stegbreite', widths)
  const lamp = p.appearance('Laternen', lamps)
  const bed = p.appearance('Bachbett', beds)
  const rail = p.appearance('Geländer', rails)
  const worn = p.appearance('Erhaltung', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const w = width === 'Breit' ? 2 : 1
  const lining = bed === 'Moosbett' ? Block.MossCobble : bed === 'Kiesrinne' ? Block.FjordShingle : Block.Mud
  const { beam } = p.palette
  const rows = lamp === 'Mitte' ? [0] : lamp === 'Widerlager' ? [1 - l, l - 1] : [1 - l, 0, l - 1]

  p.place(woodlandBed, [0, 0, 0], { halfWidth: w + 1, halfLength: 2, lining, wet: bed === 'Wasserlauf' })
  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: w, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) >= 2, rails: rail === 'Beidseitig' ? [-1, 1] : [-1], weathered: worn,
  })
  for (const z of rows) for (const side of [-1, 1] as const) {
    const x = side * (w + 1)
    p.post(x, 0, z, beam)
    p.cell(x, 1, z, beam)
    p.lantern(x, 2, z)
  }
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(3, 0, 1, beam)
  p.cell(3, 1, 1, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', lamp === 'Mitte' ? 1 : 2)
  p.describePoint('Tür', 0, 1, 0)
  p.describePoint('Stand', 0, 1, -l)
  p.describePoint('Kisten', 1, 1, -l)
})
