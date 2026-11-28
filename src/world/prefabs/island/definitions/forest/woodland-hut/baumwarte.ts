import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const rises = [4, 6, 8] as const
const crowns = ['Laub', 'Bretter', 'Offen'] as const
const posts = ['Vier Pfosten', 'Ein Stamm', 'Offene Bühne'] as const

export interface WatchStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Climb a straight timber stair onto the lookout. */
export function watchCourse(rise: number, ground: (z: number) => number): WatchStep[] {
  const steps: WatchStep[] = []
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
    'Die erste Baumwartin zog ihre Notizen am Faden hinauf. Ihre Kinder schickten zwischen den Meldungen kleine Zeichnungen mit. Eine davon wurde die erste Karte vom Waldbrand.',
    'Die Holzleute ließen beim Fortgehen immer trockenes Reisig zurück. Wer im Regen ankam, sollte das erste Feuer geschenkt bekommen.',
  ] },
  id: 'woodland-hut-3', name: 'Baumwarte', family: 'woodland-hut', residents: ['forester'], site: 'forest',
  profile: { width: 5, length: 6, height: 12, groundProbeReach: 8, maxGroundRelief: 8, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const rise = p.appearance('Höhe', rises)
  const crown = p.appearance('Krone', crowns)
  const post = p.appearance('Träger', posts)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = watchCourse(rise, z => p.ground(0, z))
  const top = course[course.length - 1]
  const wood = Block.Log
  const tread = Block.Boards
  const roof = crown === 'Laub' ? Block.Leaves : crown === 'Bretter' ? Block.Boards : 0
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      p.post(x, step.deck - 1, step.z, wood)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, tread)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
    if (step.kind === 'gang') for (const x of [-2, 2]) p.cell(x, step.deck + 1, step.z, wood)
  }
  for (let z = -1; z >= -2; z--) for (const x of [-1, 0, 1]) {
    p.post(x, top.deck - 1, z, wood)
    p.cell(x, top.deck, z, tread)
    p.box(x, top.deck + 1, z, x, top.deck + 3, z, Block.Air)
    if (roof) p.cell(x, top.deck + 3, z, roof)
  }
  if (post === 'Ein Stamm') for (let y = 0; y <= top.deck; y++) p.cell(0, y, -1, wood)
  if (post === 'Vier Pfosten') for (const [x, z] of [[-2, 0], [2, 0], [-2, -2], [2, -2]] as const) {
    for (let y = 0; y <= top.deck + 1; y++) p.cell(x, y, z, wood)
  }
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, -2, [
    { id: Item.Sunpods, count: 1 + Math.floor(p.roll(61, 1, -2) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, top.deck + 2, -2, Block.FreightCrate)
  p.post(4, top.deck, -1, wood)
  p.cell(4, top.deck + 1, -1, Block.GlowMoss)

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
      if (p.ground(x, z) < step) p.post(x, step - 1, z, wood)
      p.cell(x, step, z, approach)
      p.box(x, step + 1, z, x, step + 4, z, Block.Air)
    }
    step -= 1
  }

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', rise)
  p.describe('LaufY', course[0].deck + 1)
  p.describe('ZielY', top.deck + 1)
  p.describe('Steigung', top.deck - course[0].deck)
  p.describe('Räume', 2)
  p.describe('TürX', 0)
  p.describe('TürY', course[0].deck + 1)
  p.describe('TürZ', course[0].z)
  p.describe('StandX', 0)
  p.describe('StandY', top.deck + 1)
  p.describe('StandZ', -2)
  p.describe('KistenX', 1)
  p.describe('KistenY', top.deck + 1)
  p.describe('KistenZ', -2)
})
