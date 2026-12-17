import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const heights = [5, 7, 9] as const
const shafts = ['Basalt', 'Granit', 'Schiefer'] as const

export { ridgeCourse as columnCourse } from '../../../parts/ridge-path'

export default definePrefab({
  lore: { stories: [
    'Bei der Sturmsäule ließ die Botin ihren Rucksack liegen, um schneller Hilfe zu holen. Wochen später fand sie darin ein neues Vogelnest. Die Briefe waren trocken geblieben.',
  ] },
  id: 'summit-marker-4', name: 'Sturmsäule', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 16, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const rise = p.appearance('Höhe', heights)
  const shaft = p.appearance('Schaft', shafts)
  const stone = shaft === 'Schiefer' ? Block.SlateAshlar : shaft === 'Granit' ? Block.GraniteAshlar : Block.BasaltBricks
  const { top } = ridgePath(p, span, stone)
  const column = shaft === 'Schiefer' ? Block.SlateAshlar : shaft === 'Granit' ? Block.GraniteColumn : Block.BasaltColumn

  p.post(2, top.deck + rise, 0, column)
  p.cell(2, top.deck + rise + 1, 0, Block.GlowMoss)
  p.box(2, top.deck + rise - 1, 0, 2, top.deck + rise - 1, 3, p.palette.beam)
  p.cell(2, top.deck + rise, 3, Block.CobaltVane)
  p.box(2, top.deck + rise - 3, 2, 2, top.deck + rise - 2, 2, Block.WindCloth)
  for (const x of [2, 3]) {
    p.post(x, top.deck + 1, 1, stone)
    p.cell(x, top.deck + 2, 1, Block.StoneHalf)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.StormRivet, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 1)
  p.describe('Säule', rise)
})
