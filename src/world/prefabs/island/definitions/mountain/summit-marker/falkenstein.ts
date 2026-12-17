import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const perches = ['Gleich', 'Links höher', 'Rechts höher'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export { ridgeCourse as perchCourse } from '../../../parts/ridge-path'

export default definePrefab({
  lore: { stories: [
    'Am Falkenstein verlor ein Jäger seinen Handschuh. Im Frühjahr sah er ihn im Nest wieder, weich unter den Küken. Er bestellte sich beim Schneider nur einen neuen.',
  ] },
  id: 'summit-marker-2', name: 'Falkenstein', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const perch = p.appearance('Sitz', perches)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const { top } = ridgePath(p, span, stone)
  const left = perch === 'Links höher' ? 4 : perch === 'Rechts höher' ? 2 : 3
  const right = perch === 'Rechts höher' ? 4 : perch === 'Links höher' ? 2 : 3

  p.post(-2, top.deck + left, 0, stone)
  p.cell(-2, top.deck + left + 1, 0, Block.SurveyStone)
  p.post(2, top.deck + right, 0, stone)
  p.cell(2, top.deck + right + 1, 0, Block.SurveyStone)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Sapphire, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(4, top.deck, 1, stone)
  p.cell(4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 1)
})
