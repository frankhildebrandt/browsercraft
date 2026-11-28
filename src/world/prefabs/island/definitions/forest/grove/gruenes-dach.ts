import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const roofs = ['Laub', 'Moos', 'Herbst'] as const
const bearers = ['Ecken', 'Eine Seite', 'Kolonnade'] as const

/** Stack the roof cache so later canopy finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.Glowfigs, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Unter dem grünen Dach setzte der Dorfchor wegen eines Schauers die Probe fort. Der Klang gefiel selbst dem mürrischen Hirten. Er brachte zum nächsten Regen eine Bank mit.',
  ] },
  id: 'grove-7', name: 'Grünes Dach', family: 'grove', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Hofmaß', spans)
  const roof = p.appearance('Dach', roofs)
  const posts = p.appearance('Träger', bearers)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const cover = roof === 'Moos' ? Block.MossCobble : roof === 'Herbst' ? Block.AutumnLeaves : Block.Leaves

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) {
    for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.MossCobble)
    for (let x = -2; x <= 2; x++) p.cell(x, 3, z, cover)
  }
  for (let z = -l + 1; z <= l - 1; z++) for (const side of [-2, 2]) {
    const planted = posts === 'Ecken' ? Math.abs(z) === l - 1
      : posts === 'Eine Seite' ? side === 2 && z % 2 === 0
        : z % 2 === 0
    if (!planted) continue
    for (let y = 0; y <= 2; y++) p.cell(side, y, z, Block.Log)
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
