import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const orders = ['Absteigend', 'Aufsteigend', 'Mitte hoch'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export interface CairnStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge past three cairns. The deck climbs at most one block and never drops. */
export function cairnCourse(span: number, ground: (z: number) => number): CairnStep[] {
  const steps: CairnStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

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
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = cairnCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const sites = cairnSites(span)
  const heights = cairnHeights(order)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  sites.forEach((z, index) => {
    const rise = heights[index]
    const deck = course.find(step => step.z === z)?.deck ?? top.deck
    p.post(2, deck + rise, z, stone)
    p.cell(2, deck + rise + 1, z, Block.SurveyStone)
  })
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Garnet, count: 1 },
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
  p.describe('Räume', 3)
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
