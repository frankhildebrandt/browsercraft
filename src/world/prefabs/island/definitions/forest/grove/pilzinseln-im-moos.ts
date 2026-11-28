import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const islands = ['Drei', 'Fünf', 'Sieben'] as const
const mosses = ['Frisch', 'Leuchtend', 'Trocken'] as const
const fungi = ['Regale', 'Schleier', 'Gemischt'] as const
const counts = { Drei: 3, Fünf: 5, Sieben: 7 } as const

/** Stack the mushroom cache so later grove finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.Dewcaps, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'An den kleinen Pilzinseln ließ sich ein Wanderer über das nasse Moos leiten. Bei seiner Rückkehr waren sie verschwunden. Er merkte sich fortan auch den Himmel über dem Weg.',
  ] },
  id: 'grove-1', name: 'Pilzinseln im Moos', family: 'grove', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Hofmaß', spans)
  const count = counts[p.appearance('Inseln', islands)]
  const moss = p.appearance('Moos', mosses)
  const caps = p.appearance('Pilze', fungi)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const floor = moss === 'Trocken' ? Block.RootLoam : Block.MossCobble

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, floor)
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1
    const z = -l + 1 + Math.floor(i * (2 * l - 2) / (count - 1))
    const cap = caps === 'Regale' ? Block.ShelfFungus
      : caps === 'Schleier' ? Block.VeilMushroom
        : i % 2 === 0 ? Block.VeilMushroom : Block.ShelfFungus
    p.cell(side * 2, 0, z, floor)
    p.cell(side * 2, 1, z, cap)
    if (moss === 'Trocken') continue
    p.cell(side * 3, 0, z, floor)
    if (moss === 'Leuchtend') p.cell(side * 3, 1, z, Block.GlowMoss)
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, floor)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', count)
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
