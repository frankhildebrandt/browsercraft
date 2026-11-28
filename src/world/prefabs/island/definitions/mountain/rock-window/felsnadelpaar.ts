import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const heights = [5, 7, 9] as const
const stands = ['Gleich', 'Links höher', 'Rechts höher'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export interface NeedleStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge between the rock needles. The deck climbs at most one block and never drops. */
export function needleCourse(span: number, ground: (z: number) => number): NeedleStep[] {
  const steps: NeedleStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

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
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = needleCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const station = needleAt(span)
  const frame = course.find(step => step.z === station) ?? top
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const left = stand === 'Links höher' ? height + 2 : height
  const right = stand === 'Rechts höher' ? height + 2 : height

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  for (const [x, rise] of [[-3, left], [3, right]] as const) {
    for (const z of [station - 1, station, station + 1]) {
      if (p.ground(x, z) < frame.deck) p.post(x, frame.deck, z, stone)
    }
    for (let y = 1; y <= rise; y++) p.cell(x, frame.deck + y, station, stone)
    p.cell(x, frame.deck + 1, station - 1, stone)
    p.cell(x, frame.deck + 1, station + 1, stone)
  }
  p.cell(-3, frame.deck + left + 1, station, Block.GlowMoss)
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.SnowLichen, count: 1 },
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
  p.describe('Räume', 1)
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
