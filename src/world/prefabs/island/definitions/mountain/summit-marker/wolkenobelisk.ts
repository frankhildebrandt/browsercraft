import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const tips = ['Stumpf', 'Nadel', 'Wolke'] as const
const stones = ['Marmor', 'Granit', 'Schiefer'] as const

export interface ObeliskStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge to the obelisk. The deck climbs at most one block and never drops. */
export function obeliskCourse(span: number, ground: (z: number) => number): ObeliskStep[] {
  const steps: ObeliskStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

/** Shaft height above the deck, before the tip. */
export function obeliskRise(tip: typeof tips[number]): number {
  if (tip === 'Nadel') return 7
  if (tip === 'Wolke') return 5
  return 4
}

export default definePrefab({
  lore: { stories: [
    'Den Obelisken sah man manchmal über den Wolken, noch ehe man den Berg erahnte. Ein verirrter Pilot beschrieb später nur diesen Schatten. Danach konnten die Kartierer seine Route wiederfinden.',
  ] },
  id: 'summit-marker-7', name: 'Wolkenobelisk', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 14, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const tip = p.appearance('Spitze', tips)
  const stoneName = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = obeliskCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Granit' ? Block.GraniteAshlar : Block.MarbleTiles
  const rise = obeliskRise(tip)
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  for (const x of [2, 3]) {
    p.cell(x, top.deck, 0, stone)
    p.cell(x, top.deck + 1, 0, stone)
  }
  for (let y = 2; y <= rise; y++) p.cell(2, top.deck + y, 0, stone)
  if (tip === 'Wolke') {
    p.cell(2, top.deck + rise + 1, 0, Block.Snow)
    p.cell(3, top.deck + rise + 1, 0, Block.Snow)
    p.cell(2, top.deck + rise + 2, 0, Block.Snow)
  } else if (tip === 'Nadel') p.cell(2, top.deck + rise + 1, 0, stone)
  else p.cell(2, top.deck + rise + 1, 0, Block.SurveyStone)
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Sunprism, count: 1 },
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
  p.describe('Schaft', rise)
})
