import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [6, 8, 10] as const
const depths = ['Flach', 'Durchgang', 'Torhaus'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export interface GateStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge through the highland gate. The deck climbs at most one block and never drops. */
export function gateCourse(span: number, ground: (z: number) => number): GateStep[] {
  const steps: GateStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

/** The gate stands clear of the entrance, with room for a short passage. */
export function gateAt(span: number): number {
  return Math.floor(span / 2)
}

/** How many blocks the roof runs to either side of the gate. */
export function passageReach(depth: typeof depths[number]): number {
  if (depth === 'Torhaus') return 2
  if (depth === 'Durchgang') return 1
  return 0
}

export default definePrefab({
  lore: { stories: [
    'Am Steintor verschenkte die Führerin ihre letzte Kerze. Der Gast stellte sie ins Tor, und beide fanden im Schein zurück. Sie nannte das später ihre beste Handelsfahrt.',
  ] },
  id: 'rock-window-8', name: 'Steintor im Hochland', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 8, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const depth = p.appearance('Tiefe', depths)
  const stoneName = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = gateCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const station = gateAt(span)
  const frame = course.find(step => step.z === station) ?? top
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const reach = passageReach(depth)
  const jambs = depth === 'Torhaus' ? [-3, -2, 2, 3] : [-2, 2]

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 4, step.z, Block.Air)
    }
  }
  for (let z = station - reach; z <= station + reach; z++) {
    const deck = course.find(step => step.z === z)?.deck ?? frame.deck
    for (const x of jambs) {
      if (p.ground(x, z) < deck) p.post(x, deck, z, stone)
      for (let y = 1; y <= 4; y++) p.cell(x, deck + y, z, stone)
      if (depth === 'Torhaus') p.cell(x, deck + 5, z, stone)
    }
    for (const x of [-1, 0, 1]) p.cell(x, deck + 4, z, stone)
  }
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.SilverIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, top.deck + 2, 0, Block.FreightCrate)
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)
  p.cell(4, frame.deck + 1, station, Block.SurveyStone)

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
  p.describe('Räume', reach + 1)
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
