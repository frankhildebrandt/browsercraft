import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [5, 7, 9] as const
const beds = ['Eine Seite', 'Beide', 'Ecken'] as const
const walls = ['Offen', 'Niedrig', 'Hoch'] as const
const growths = ['Farn', 'Wurzel', 'Moos'] as const

/** Side beds of the overgrown court, kept off the center path and the entrance row. */
export function courtBeds(length: number, bed: typeof beds[number]): { x: number, z: number }[] {
  const inner = Math.max(0, length - 2)
  if (bed === 'Ecken') {
    const zs = inner === 0 ? [0] : [inner, -inner]
    return zs.flatMap(z => [{ x: 2, z }, { x: -2, z }])
  }
  const sides = bed === 'Beide' ? [2, -2] : [2]
  const cells: { x: number, z: number }[] = []
  for (const x of sides) for (let z = -inner; z <= inner; z += 2) cells.push({ x, z })
  return cells
}

export default definePrefab({
  lore: { stories: [
    'In den verwachsenen Hof brachte eine Hirtin ihr krankes Schaf. Die Mauern hielten den Wind fern. Im Frühjahr weideten dort zwei Lämmer zwischen den lose gewordenen Steinen.',
  ] },
  id: 'woodland-ruin-7', name: 'Verwachsener Hof', family: 'woodland-ruin', site: 'forest',
  profile: { width: 5, length: 6, height: 5, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const span = p.appearance('Hofmaß', spans)
  const bed = p.appearance('Beete', beds)
  const wall = p.appearance('Einfassung', walls)
  const growth = p.appearance('Bewuchs', growths)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const coat = growth === 'Farn' ? Block.BogFern : growth === 'Wurzel' ? Block.RootWicker : Block.GlowMoss
  const top = wall === 'Hoch' ? 2 : wall === 'Niedrig' ? 1 : 0

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.MossCobble)
  for (const cell of courtBeds(l, bed)) {
    p.post(cell.x, 0, cell.z, Block.MossCobble)
    for (let y = 1; y <= top; y++) p.cell(cell.x, y, cell.z, Block.MossCobble)
    p.cell(cell.x, top + 1, cell.z, coat)
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  for (const x of [-1, 1]) {
    p.box(x, 1, l, x, 3, l, Block.RootWicker)
    p.post(x * 3, 1, l - 1, Block.MossCobble)
    p.box(x * 3, 1, l - 2, x * 3, 1, 1 - l, Block.MossTrellis)
    p.box(x * 2, 1, l - 1, x * 2, 1, l, Block.RootWicker)
    p.cell(x, 4, l, coat)
  }
  p.box(-2, 3, l, 2, 3, l, Block.Leaves)
  p.post(-2, 1, 1 - l, Block.WoodPaneling)
  p.cell(-2, 2, 1 - l, Block.CeramicJug)
  p.cell(-1, 1, 1 - l, Block.WickerStool)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.treasure(1, 1, -l, [
    { id: Item.Dewcaps, count: 1 + Math.floor(p.roll(61, 1, -l) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 1, 1 - l, Block.WickerStool)
  p.post(4, 0, 1, Block.MossCobble)
  p.cell(4, 1, 1, Block.GlowMoss)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', bed === 'Ecken' ? 4 : bed === 'Beide' ? 2 : 1)
  p.describe('LaufY', 1)
  p.describePoint('Tür', 0, 1, l)
  p.describePoint('Stand', 0, 1, -l)
  p.describePoint('Kisten', 1, 1, -l)
})
