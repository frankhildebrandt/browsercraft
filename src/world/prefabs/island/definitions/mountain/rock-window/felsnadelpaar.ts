import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const heights = [5, 7, 9] as const
const stands = ['Gleich', 'Links höher', 'Rechts höher'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export { ridgeCourse as needleCourse } from '../../../parts/ridge-path'

/** The station where the two needles stand, clear of the entrance. */
export function needleAt(span: number): number {
  return Math.floor(span / 2)
}

export default definePrefab({
  lore: { stories: [
    'Eine Kletterin spannte zwischen den Nadeln ihr rotes Tuch. Vom Tal sah ihr kleiner Bruder endlich, wie breit der Spalt wirklich war, den sie jeden Morgen überquerte.',
  ] },
  id: 'rock-window-3', name: 'Felsnadelpaar', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 16, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const height = p.appearance('Höhe', heights)
  const stand = p.appearance('Stand', stands)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const { course, top } = ridgePath(p, span, stone)
  const station = needleAt(span)
  const frame = course.find(step => step.z === station) ?? top
  const left = stand === 'Links höher' ? height + 2 : height
  const right = stand === 'Rechts höher' ? height + 2 : height

  for (const [x, rise] of [[-3, left], [3, right]] as const) {
    for (const z of [station - 1, station, station + 1]) {
      if (p.ground(x, z) < frame.deck) p.post(x, frame.deck, z, stone)
    }
    for (let y = 1; y <= rise; y++) p.cell(x, frame.deck + y, station, stone)
    p.cell(x, frame.deck + 1, station - 1, stone)
    p.cell(x, frame.deck + 1, station + 1, stone)
  }
  p.cell(-3, frame.deck + left + 1, station, Block.GlowMoss)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.SnowLichen, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 1)
})
