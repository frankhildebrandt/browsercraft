import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [8, 10, 12] as const
const gaps = ['Eng', 'Mittel', 'Weit'] as const
const orders = ['Gleich', 'Vorderer höher', 'Hinterer höher'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export { ridgeCourse as pairCourse } from '../../../parts/ridge-path'

/** Two arch stations, clear of the entrance. The first is farther along the path. */
export function pairStations(span: number, gap: typeof gaps[number]): [number, number] {
  const near = span - 2
  const far = gap === 'Eng' ? near - 2 : gap === 'Mittel' ? near - 4 : 1
  return [far, near]
}

/** Keystone height of one arch. The near station is the one closer to the entrance. */
export function pairRise(order: typeof orders[number], near: boolean): number {
  if (order === 'Gleich') return 4
  if (order === 'Vorderer höher') return near ? 6 : 4
  return near ? 4 : 6
}

export default definePrefab({
  lore: { stories: [
    'Unter dem Doppelbogen konnten zwei Verirrte einander sehen, aber nicht hören. Sie hoben abwechselnd ihren Stock. So fanden beide zum schmalen verbindenden Pfad.',
  ] },
  id: 'rock-window-7', name: 'Doppelbogen am Grat', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 8, height: 14, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const gap = p.appearance('Abstand', gaps)
  const order = p.appearance('Höhen', orders)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const { course, top } = ridgePath(p, span, stone)
  const stations = pairStations(span, gap)
  const nearZ = Math.max(...stations)

  for (const z of stations) {
    const deck = course.find(step => step.z === z)?.deck ?? top.deck
    const key = pairRise(order, z === nearZ)
    const spring = key === 6 ? 5 : 3
    for (const x of [-2, 2]) {
      if (p.ground(x, z) < deck) p.post(x, deck, z, stone)
      for (let y = 1; y <= spring; y++) p.cell(x, deck + y, z, stone)
    }
    for (const x of [-1, 1]) p.cell(x, deck + spring, z, stone)
    if (key === 6) for (const x of [-1, 1]) p.cell(x, deck + 4, z, stone)
    for (const x of [-1, 1]) p.box(x, deck + spring, z, x, deck + key, z, stone)
    p.cell(0, deck + key, z, stone)
    p.cell(0, deck + key + 1, z, Block.CarvedKeystone)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.GoldIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', stations.length)
})
