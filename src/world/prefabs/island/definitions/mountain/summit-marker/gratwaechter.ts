import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const watches = ['Beide', 'Links', 'Rechts'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export interface GuardianStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge between the guardians. The deck climbs at most one block and never drops. */
export function guardianCourse(span: number, ground: (z: number) => number): GuardianStep[] {
  const steps: GuardianStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

/** Standing height above the deck. A short side is seated. */
export function guardianHeights(watch: typeof watches[number]): { left: number, right: number } {
  if (watch === 'Links') return { left: 3, right: 1 }
  if (watch === 'Rechts') return { left: 1, right: 3 }
  return { left: 3, right: 3 }
}

export default definePrefab({
  lore: { stories: [
    'Der Gratwächter versperrte früher einem Schlitten den Weg. Die Träger rückten ihn zur Seite. Beim nächsten Sturm merkten sie, dass genau dort der sichere Grat endete, und stellten ihn zurück.',
  ] },
  id: 'summit-marker-8', name: 'Gratwächter', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const watch = p.appearance('Wache', watches)
  const stoneName = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = guardianCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const heights = guardianHeights(watch)
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  for (const [x, high] of [[-2, heights.left], [2, heights.right]] as const) {
    for (let y = 1; y <= high; y++) p.cell(x, top.deck + y, 0, stone)
    if (high > 1) p.cell(x, top.deck + high + 1, 0, Block.SurveyStone)
  }
  if (heights.left > 1) {
    p.cell(-3, top.deck + 2, 0, stone)
    p.cell(-3, top.deck + 3, 0, Block.GlowMoss)
  }
  if (heights.right > 1) p.cell(3, top.deck + 2, 0, stone)
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Emerald, count: 1 },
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
