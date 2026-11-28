import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const rises = [4, 6, 8] as const
const roofs = ['Bretter', 'Laub', 'Offen'] as const
const rooms = ['Schmal', 'Breit'] as const

export interface CrownStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Climb a plank stair into the canopy house. */
export function crownCourse(rise: number, ground: (z: number) => number): CrownStep[] {
  const steps: CrownStep[] = []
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
    'Das Bretterhaus schwankte im Wind. Der Zimmermann wollte es versteifen, bis er merkte, dass die nachgiebigen Verbindungen den letzten Sturm besser überstanden hatten als sein Schuppen.',
  ] },
  id: 'woodland-hut-7', name: 'Bretterhaus in den Kronen', family: 'woodland-hut', residents: ['forester'], site: 'forest',
  profile: { width: 5, length: 6, height: 12, groundProbeReach: 8, maxGroundRelief: 8, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const rise = p.appearance('Höhe', rises)
  const roof = p.appearance('Dach', roofs)
  const room = p.appearance('Zimmer', rooms)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = crownCourse(rise, z => p.ground(0, z))
  const top = course[course.length - 1]
  const cover = roof === 'Laub' ? Block.Leaves : roof === 'Bretter' ? Block.Boards : 0
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const width = room === 'Breit' ? 1 : 0

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      p.post(x, step.deck - 1, step.z, Block.Log)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, Block.Boards)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
    if (step.kind === 'gang' && step.z !== 0) for (const x of [-2, 2]) p.cell(x, step.deck + 1, step.z, Block.Log)
  }
  for (let z = -1; z >= -3; z--) for (let x = -width; x <= width; x++) {
    p.post(x, top.deck - 1, z, Block.Log)
    p.cell(x, top.deck, z, Block.Boards)
    p.box(x, top.deck + 1, z, x, top.deck + 2, z, Block.Air)
    if (cover) p.cell(x, top.deck + 3, z, cover)
  }
  for (let z = -1; z >= -3; z--) for (const x of [-width - 1, width + 1]) {
    if (z === -1 && x === 0) continue
    p.cell(x, top.deck + 1, z, Block.Boards)
  }
  p.cell(0, top.deck + 1, -1, Block.Air)
  for (let x = -width; x <= width; x++) if (x !== 0) p.cell(x, top.deck + 1, -3, Block.Boards)
  p.cell(0, top.deck + 1, -3, Block.Boards)
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  const chestX = width > 0 ? 1 : 0
  const chestZ = width > 0 ? -2 : -3
  p.treasure(chestX, top.deck + 1, chestZ, [
    { id: Item.CloudHaws, count: 1 + Math.floor(p.roll(61, chestX, chestZ) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(chestX, top.deck + 2, chestZ, Block.FreightCrate)
  p.post(4, top.deck, -1, Block.Log)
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
      if (p.ground(x, z) < step) p.post(x, step - 1, z, Block.Log)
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
  p.describe('KistenX', chestX)
  p.describe('KistenY', top.deck + 1)
  p.describe('KistenZ', chestZ)
})
