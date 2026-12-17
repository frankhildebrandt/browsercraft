import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const counts = ['Drei', 'Fünf', 'Sieben'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export { ridgeCourse as wishCourse } from '../../../parts/ridge-path'

/** Wish stones beside the path, never on the entrance cell. */
export function wishSites(span: number, count: number): number[] {
  const room = Math.max(1, span)
  const n = Math.min(count, room)
  const sites: number[] = []
  for (let i = 0; i < n; i++) sites.push(Math.round(i * (room - 1) / Math.max(1, n - 1)))
  return sites
}

export default definePrefab({
  lore: { stories: [
    'Eine Witwe legte ihren Wunschstein neben den eines Fremden. Beide rollten den Hang hinab und blieben am selben Busch liegen. Die beiden Suchenden stiegen gemeinsam wieder auf.',
  ] },
  id: 'summit-marker-5', name: 'Wunschsteine', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 8, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const countName = p.appearance('Anzahl', counts)
  const count = countName === 'Sieben' ? 7 : countName === 'Fünf' ? 5 : 3
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const { course, top } = ridgePath(p, span, stone)
  const sites = wishSites(span, count)

  for (const z of sites) {
    const deck = course.find(step => step.z === z)?.deck ?? top.deck
    p.cell(2, deck, z, stone)
    p.cell(2, deck + 1, z, stone)
    p.cell(2, deck + 2, z, Block.SurveyStone)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Ruby, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', sites.length)
})
