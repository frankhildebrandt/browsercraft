import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const orders = ['Absteigend', 'Aufsteigend', 'Mitte hoch'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export { ridgeCourse as cairnCourse } from '../../../parts/ridge-path'

/** Cairn stations beside the path, clear of the entrance. */
export function cairnSites(span: number): number[] {
  if (span <= 4) return [0, 1, 2]
  if (span <= 6) return [0, 2, 4]
  return [0, 3, 6]
}

/** Heights above the deck, ordered from the far cairn toward the entrance. */
export function cairnHeights(order: typeof orders[number]): number[] {
  if (order === 'Aufsteigend') return [4, 3, 2]
  if (order === 'Mitte hoch') return [2, 4, 2]
  return [2, 3, 4]
}

export default definePrefab({
  lore: { stories: [
    'Drei verlorene Brüder errichteten je einen Steinmann und warteten. Als der Nebel hob, sah jeder die beiden anderen Haufen und wusste, dass alle heil oben waren.',
  ] },
  id: 'summit-marker-3', name: 'Dreifacher Steinmann', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const order = p.appearance('Folge', orders)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const { course, top } = ridgePath(p, span, stone)
  const sites = cairnSites(span)
  const heights = cairnHeights(order)

  sites.forEach((z, index) => {
    const rise = heights[index]
    const deck = course.find(step => step.z === z)?.deck ?? top.deck
    p.post(2, deck + rise, z, stone)
    p.cell(2, deck + rise + 1, z, Block.SurveyStone)
  })
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Garnet, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 3)
})
