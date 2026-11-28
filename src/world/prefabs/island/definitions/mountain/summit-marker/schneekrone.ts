import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const forms = ['Ring', 'Halbmond', 'Spitze'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export interface CrownStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge to the snow crown. The deck climbs at most one block and never drops. */
export function crownCourse(span: number, ground: (z: number) => number): CrownStep[] {
  const steps: CrownStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

/** Crown stones around the far end, clear of the walked cells. */
export function crownCells(form: typeof forms[number]): { x: number, z: number, high: number }[] {
  if (form === 'Halbmond') return [
    { x: 2, z: 0, high: 1 }, { x: -2, z: 0, high: 1 },
    { x: 2, z: -1, high: 1 }, { x: -2, z: -1, high: 1 },
  ]
  if (form === 'Spitze') return [
    { x: 2, z: 0, high: 4 }, { x: -2, z: 0, high: 1 }, { x: 0, z: -1, high: 2 },
  ]
  return [
    { x: 2, z: 0, high: 1 }, { x: -2, z: 0, high: 1 },
    { x: 2, z: -1, high: 1 }, { x: -2, z: -1, high: 1 },
    { x: 0, z: -1, high: 1 },
  ]
}

export default definePrefab({
  lore: { stories: [
    'Die Schneekrone glitzerte einst bis in die Schlafkammer eines kranken Kindes. Als der Schnee schmolz, legte der Vater einen hellen Stein an die Stelle. Das Leuchten blieb.',
  ] },
  id: 'summit-marker-6', name: 'Schneekrone', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const form = p.appearance('Form', forms)
  const stoneName = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = crownCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  for (const cell of crownCells(form)) {
    p.cell(cell.x, top.deck, cell.z, stone)
    for (let y = 1; y <= cell.high; y++) p.cell(cell.x, top.deck + y, cell.z, stone)
    p.cell(cell.x, top.deck + cell.high + 1, cell.z, Block.Snow)
  }
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.FrostSloes, count: 1 + Math.floor(p.roll(61, 1, 0) * 2) },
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
  p.describe('Räume', crownCells(form).length)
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
