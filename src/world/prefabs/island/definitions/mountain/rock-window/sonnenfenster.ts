import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const rays = ['Vier', 'Acht', 'Kranz'] as const
const stones = ['Kalk', 'Marmor', 'Sonnenstein'] as const

export { ridgeCourse as sunCourse } from '../../../parts/ridge-path'

/** The sun window stands clear of the entrance. */
export function sunAt(span: number): number {
  return Math.floor(span / 2)
}

export default definePrefab({
  lore: { stories: [
    'Ein Maler wartete drei Wochen auf das Licht im Sonnenfenster. Als es kam, lieh er seinen Platz einer alten Frau. Das Bild malte er später aus ihrer Beschreibung.',
  ] },
  id: 'rock-window-6', name: 'Sonnenfenster', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 12, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const ray = p.appearance('Strahlen', rays)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Sonnenstein' ? Block.SunstoneBrick : stoneName === 'Marmor' ? Block.MarbleTiles : Block.LimestoneAshlar
  const { course, top } = ridgePath(p, span, stone)
  const station = sunAt(span)
  const frame = course.find(step => step.z === station) ?? top
  const deck = frame.deck

  for (const x of [-2, 2]) {
    if (p.ground(x, station) < deck) p.post(x, deck, station, stone)
    for (let y = 1; y <= 4; y++) p.cell(x, deck + y, station, stone)
  }
  for (const x of [-1, 0, 1]) p.cell(x, deck + 4, station, stone)
  p.cell(0, deck + 5, station, Block.Sunlens)
  if (ray !== 'Kranz') {
    for (const x of [-3, 3]) p.cell(x, deck + 2, station, stone)
    p.cell(0, deck + 6, station, stone)
  }
  if (ray === 'Acht') {
    for (const x of [-3, 3]) {
      p.cell(x, deck + 1, station, stone)
      p.cell(x, deck + 4, station, stone)
    }
  }
  if (ray === 'Kranz') {
    for (const x of [-3, 3]) for (let y = 2; y <= 4; y++) p.cell(x, deck + y, station, stone)
    for (const x of [-2, 2]) p.cell(x, deck + 5, station, stone)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Sunpods, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 1)
})
