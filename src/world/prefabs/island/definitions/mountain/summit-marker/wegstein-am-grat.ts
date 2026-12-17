import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const marks = ['Steinmann', 'Platte', 'Säule'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export { ridgeCourse as waystoneCourse } from '../../../parts/ridge-path'

export default definePrefab({
  lore: { stories: [
    'Der Wegstein war unter Schnee unsichtbar. Ein Mädchen band ihren Schal daran. Der Schal wies den Heimkehrern den Weg, und sie brachten ihr im Frühjahr Wolle für drei neue.',
  ] },
  id: 'summit-marker-1', name: 'Wegstein am Grat', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const mark = p.appearance('Mal', marks)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const { top } = ridgePath(p, span, stone)

  p.post(2, top.deck + (mark === 'Platte' ? 1 : 3), 0, mark === 'Säule' ? Block.GraniteColumn : stone)
  p.cell(2, top.deck + (mark === 'Platte' ? 2 : 4), 0, Block.SurveyStone)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Opal, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(4, top.deck, 0, stone)
  p.cell(4, top.deck + 1, 0, Block.GlowMoss)

  p.describe('Räume', 1)
})
