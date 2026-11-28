import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const crowns = ['Dicht', 'Lückig', 'Herbst'] as const
const spreads = ['Fächer', 'Einseitig', 'Verschlungen'] as const

/** Stack the fallen-crown cache so later canopy finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.AmberApricots, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Im gefallenen Wipfel pflückte der kleinste Junge plötzlich die Zapfen, die sein Bruder nie erreicht hatte. Er legte die schönsten auf dessen Fensterbrett.',
  ] },
  id: 'fallen-log-6', name: 'Wipfel im Unterholz', family: 'fallen-log', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Wipfellänge', spans)
  const crown = p.appearance('Krone', crowns)
  const spread = p.appearance('Auslage', spreads)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const bark = Block.Deadwood + p.rotation % 2
  const leaves = crown === 'Herbst' ? Block.AutumnLeaves : p.palette.growth
  const sides = spread === 'Einseitig' ? [1] : [-1, 1]

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, bark)
  for (let z = -l; z <= l; z++) for (const side of sides) {
    const tangled = spread === 'Verschlungen' && side === 1 ? z + 1 : z
    if (tangled < -l || tangled > l) continue
    if (crown === 'Lückig' && z % 2 !== 0) continue
    p.cell(side * 2, 0, tangled, bark)
    p.cell(side * 2, 1, tangled, leaves)
    if (crown === 'Dicht') p.cell(side * 3, 1, tangled, leaves)
  }
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, bark)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', spread === 'Einseitig' ? 1 : 2)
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
