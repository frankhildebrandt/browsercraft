import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const plates = ['Scheibe', 'Hoch', 'Schräg'] as const
const thickets = ['Farne', 'Dornen', 'Lücke'] as const

/** Stack the root-plate cache so later soil finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.MistBerries, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'An der aufgerichteten Erde sah eine Sammlerin zum ersten Mal, wie tief ihre Lieblingskräuter wurzelten. Von da an nahm sie beim Pflücken immer nur die Blätter.',
  ] },
  id: 'fallen-log-1', name: 'Wurzelplatte im Dickicht', family: 'fallen-log', site: 'forest',
  profile: { width: 7, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Stammlänge', spans)
  const plate = p.appearance('Platte', plates)
  const thicket = p.appearance('Dickicht', thickets)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const bark = Block.Deadwood + p.rotation % 2
  const brush = thicket === 'Dornen' ? Block.MistBerryBramble : Block.BogFern
  const radius = plate === 'Hoch' ? 3 : 2
  const crown = plate === 'Hoch' ? 5 : 3

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, bark)
  for (let z = -l + 1; z <= l; z++) for (const side of [-2, 2]) {
    if (thicket === 'Lücke' && (side < 0 || z % 2 !== 0)) continue
    p.cell(side, 1, z, brush)
  }
  for (let x = -radius; x <= radius; x++) for (let y = 0; y <= crown; y++) {
    if (plate === 'Schräg' && y === crown && Math.abs(x) > 1) continue
    const z = plate === 'Schräg' && x > 0 ? -l + 1 : -l
    const soil = Math.abs(x) === 1 && y >= 1 && y <= 2
    p.cell(x, y, z, soil ? Block.RootLoam : Block.RootWicker)
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, bark)
  p.cell(5, 1, 2, Block.GlowMoss)
  p.post(4, 0, 0, bark)
  p.cell(4, 1, 0, Block.RootTotem)
  furnishCache(p, -1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', -l)
  p.describe('KistenX', -1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -l)
})
