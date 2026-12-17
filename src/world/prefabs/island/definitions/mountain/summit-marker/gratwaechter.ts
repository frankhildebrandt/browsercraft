import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const watches = ['Beide', 'Links', 'Rechts'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export { ridgeCourse as guardianCourse } from '../../../parts/ridge-path'

/** Standing height above the deck. A short side is seated. */
export function guardianHeights(watch: typeof watches[number]): { left: number, right: number } {
  if (watch === 'Links') return { left: 3, right: 1 }
  if (watch === 'Rechts') return { left: 1, right: 3 }
  return { left: 3, right: 3 }
}

export default definePrefab({
  lore: { stories: [
    'Der Gratwächter versperrte früher einem Schlitten den Weg. Die Träger rückten ihn zur Seite. Beim nächsten Sturm merkten sie, dass genau dort der sichere Grat endete, und stellten ihn zurück.',
  ] },
  id: 'summit-marker-8', name: 'Gratwächter', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const watch = p.appearance('Wache', watches)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const { top } = ridgePath(p, span, stone)
  const heights = guardianHeights(watch)

  for (const [x, high] of [[-2, heights.left], [2, heights.right]] as const) {
    p.post(x, top.deck + high, 0, stone)
    if (high > 1) p.cell(x, top.deck + high + 1, 0, Block.SurveyStone)
  }
  if (heights.left > 1) {
    p.cell(-3, top.deck + 2, 0, stone)
    p.cell(-3, top.deck + 3, 0, Block.GlowMoss)
  }
  if (heights.right > 1) p.cell(3, top.deck + 2, 0, stone)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Emerald, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 1)
})
