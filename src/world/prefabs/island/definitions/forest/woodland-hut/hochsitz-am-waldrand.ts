import { Block, Item } from '../../../../../block-ids'
import { pairedSteps } from '../../../parts/entrance-steps'
import { definePrefab } from '../../../prefab-design'

const rises = [3, 5, 7] as const
const views = ['Gerade', 'Rechts', 'Links'] as const
const roofs = ['Bretter', 'Laub', 'Offen'] as const

export interface SeatStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Climb the narrow ladder of the high seat. */
export function seatCourse(rise: number, ground: (z: number) => number): SeatStep[] {
  const steps: SeatStep[] = []
  let deck = ground(rise) + 1
  for (let i = 0; i <= rise; i++) {
    const before = deck
    const floor = ground(rise - i) + 1 + i
    if (floor > deck) deck += 1
    steps.push({ z: rise - i, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

export default definePrefab({
  lore: { stories: [
    'Der Jäger sah vom Hochsitz aus ein Reh dieselbe Lichtung dreimal umgehen. Unten fand er eine Falle, die jemand vergessen hatte. Er zerlegte sie zu Stufen für den Aufstieg.',
  ] },
  id: 'woodland-hut-8', name: 'Hochsitz am Waldrand', family: 'woodland-hut', residents: ['forester'], site: 'forest',
  profile: { width: 5, length: 6, height: 11, groundProbeReach: 8, maxGroundRelief: 8, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 7,
}, p => {
  const rise = p.appearance('Höhe', rises)
  const view = p.appearance('Blick', views)
  const roof = p.appearance('Dach', roofs)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = seatCourse(rise, z => p.ground(0, z))
  const top = course[course.length - 1]
  const cover = roof === 'Laub' ? Block.Leaves : roof === 'Bretter' ? Block.Boards : 0
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const facing = view === 'Rechts' ? (p.rotation + 3) % 4 : view === 'Links' ? (p.rotation + 1) % 4 : (p.rotation + 2) % 4

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      p.post(x, step.deck - 1, step.z, Block.Log)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, Block.Boards)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
    if (step.kind === 'gang' && step.z !== 0) for (const x of [-2, 2]) p.post(x, step.deck + 1, step.z, Block.Log)
  }
  for (let z = -1; z >= -2; z--) for (const x of [-1, 0, 1]) {
    p.post(x, top.deck - 1, z, Block.Log)
    p.cell(x, top.deck, z, Block.Boards)
    p.box(x, top.deck + 1, z, x, top.deck + 2, z, Block.Air)
    if (cover) p.cell(x, top.deck + 3, z, cover)
  }
  const sill = (x: number, z: number) => {
    p.cell(x, top.deck + 1, z, Block.Boards)
    p.cell(x, top.deck + 2, z, Block.Air)
  }
  const wall = (x: number, z: number) => {
    p.cell(x, top.deck + 1, z, Block.Boards)
    p.cell(x, top.deck + 2, z, Block.Boards)
  }
  for (const x of [-1, 0, 1]) (view === 'Gerade' ? sill : wall)(x, -2)
  for (const z of [-1, -2]) {
    (view === 'Links' ? sill : wall)(-2, z)
    ;(view === 'Rechts' ? sill : wall)(2, z)
  }
  if (cover) for (const x of [-2, 2]) {
    p.post(x, top.deck + 2, -2, Block.Log)
    p.cell(x, top.deck + 3, -2, cover)
  }
  p.cell(-1, top.deck + 1, -1, Block.OakStairs + facing)
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, -1, [
    { id: Item.CliffCapers, count: 1 + Math.floor(p.roll(61, 1, -1) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(4, top.deck, -1, Block.Log)
  p.cell(4, top.deck + 1, -1, Block.GlowMoss)

  p.place(pairedSteps, [0, course[0].deck, course[0].z], { footing: Block.Log, tread: Block.OakStairs, reach: 12 })
  p.workspot('watch', 0, -1, [0, -5], top.deck + 1)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', rise)
  p.describe('LaufY', course[0].deck + 1)
  p.describe('ZielY', top.deck + 1)
  p.describe('Steigung', top.deck - course[0].deck)
  p.describe('Räume', 2)
  p.describePoint('Tür', 0, course[0].deck + 1, course[0].z)
  p.describePoint('Stand', 0, top.deck + 1, -1)
  p.describePoint('Kisten', 1, top.deck + 1, -1)
})
