import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const counts = ['Eins', 'Zwei', 'Drei'] as const
const crowns = ['Glatt', 'Sims', 'Giebel'] as const

export interface ChalkStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge through the chalk windows. The deck climbs at most one block and never drops. */
export function chalkCourse(span: number, ground: (z: number) => number): ChalkStep[] {
  const steps: ChalkStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

/** Window stations on the path, clear of the entrance. */
export function windowStations(span: number, count: typeof counts[number]): number[] {
  const mid = Math.floor(span / 2)
  if (count === 'Eins') return [mid]
  if (count === 'Zwei') {
    const near = Math.max(mid + 1, span - 2)
    return near === mid ? [mid] : [1, near]
  }
  if (span <= 4) return [1, 2, 3]
  if (span === 6) return [1, 3, 5]
  return [2, 4, 6]
}

export default definePrefab({
  lore: { stories: [
    'Am Kalkfenster waren die Ränder geschwärzt. Hier kochte eine Familie früher ihren Kaffee und schaute dabei hinüber zum verlorenen Hof. Ihr Enkel fand den Platz am Ruß wieder.',
  ] },
  id: 'rock-window-4', name: 'Kalkfenster', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 12, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const count = p.appearance('Fenster', counts)
  const crown = p.appearance('Krone', crowns)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = chalkCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stone = Block.LimestoneAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const stations = windowStations(span, count)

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
    for (const x of [-2, 2]) {
      if (p.ground(x, z) < deck) p.post(x, deck, z, stone)
      for (let y = 1; y <= 3; y++) p.cell(x, deck + y, z, stone)
    }
    for (const x of [-1, 0, 1]) p.cell(x, deck + 3, z, stone)
    if (crown === 'Sims') for (const x of [-3, 3]) p.cell(x, deck + 2, z, stone)
    if (crown === 'Giebel') {
      for (const x of [-1, 1]) p.cell(x, deck + 4, z, stone)
      p.cell(0, deck + 5, z, stone)
    }
  }
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Glass, count: 1 },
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
