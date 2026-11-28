import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [8, 10, 12] as const
const gaps = ['Eng', 'Mittel', 'Weit'] as const
const orders = ['Gleich', 'Vorderer höher', 'Hinterer höher'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export interface PairStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge through both arches. The deck climbs at most one block and never drops. */
export function pairCourse(span: number, ground: (z: number) => number): PairStep[] {
  const steps: PairStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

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
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = pairCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const stations = pairStations(span, gap)
  const nearZ = Math.max(...stations)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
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
    p.cell(0, deck + key, z, stone)
    p.cell(0, deck + key + 1, z, Block.CarvedKeystone)
  }
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.GoldIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, top.deck + 2, 0, Block.FreightCrate)
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  const approach = Block.OakStairs + ((p.rotation + 2) % 4)
  let step = course[0].deck
  for (let z = course[0].z + 1; z <= course[0].z + 12; z++) {
    const low = Math.min(p.ground(0, z), p.ground(1, z))
    if (low >= step) {
      for (const x of [0, 1]) p.box(x, low + 1, z, x, low + 4, z, Block.Air)
      p.access(0, z)
      break
    }
    for (const x of [0, 1]) {
      if (p.ground(x, z) < step) p.post(x, step - 1, z, stone)
      p.cell(x, step, z, approach)
      p.box(x, step + 1, z, x, step + 4, z, Block.Air)
    }
    step -= 1
  }

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', span)
  p.describe('LaufY', course[0].deck + 1)
  p.describe('ZielY', top.deck + 1)
  p.describe('Steigung', top.deck - course[0].deck)
  p.describe('Räume', stations.length)
  p.describe('TürX', 0)
  p.describe('TürY', course[0].deck + 1)
  p.describe('TürZ', course[0].z)
  p.describe('StandX', 0)
  p.describe('StandY', top.deck + 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', 1)
  p.describe('KistenY', top.deck + 1)
  p.describe('KistenZ', 0)
})
