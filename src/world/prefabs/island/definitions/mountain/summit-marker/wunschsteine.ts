import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const counts = ['Drei', 'Fünf', 'Sieben'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export interface WishStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge past the wish stones. The deck climbs at most one block and never drops. */
export function wishCourse(span: number, ground: (z: number) => number): WishStep[] {
  const steps: WishStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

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
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = wishCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const sites = wishSites(span, count)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  for (const z of sites) {
    const deck = course.find(step => step.z === z)?.deck ?? top.deck
    p.cell(2, deck, z, stone)
    p.cell(2, deck + 1, z, stone)
    p.cell(2, deck + 2, z, Block.SurveyStone)
  }
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Ruby, count: 1 },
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
  p.describe('Räume', sites.length)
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
