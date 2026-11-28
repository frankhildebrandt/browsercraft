import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const eyes = ['Rund', 'Oval', 'Schlitz'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export interface EyeStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge through the rock eye. The deck climbs at most one block and never drops. */
export function eyeCourse(span: number, ground: (z: number) => number): EyeStep[] {
  const steps: EyeStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

/** The window sits on the path, clear of the entrance. */
export function eyeAt(span: number): number {
  return Math.floor(span / 2)
}

export default definePrefab({
  lore: { stories: [
    'Durch das Felsenauge fiel am Erntemorgen Licht genau auf die Dorfwaage. Als das Dorf umzog, nahm es die Waage mit und ließ das Licht an seinem alten Platz.',
  ] },
  id: 'rock-window-1', name: 'Felsenauge', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const eye = p.appearance('Auge', eyes)
  const stoneName = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = eyeCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const station = eyeAt(span)
  const frame = course.find(step => step.z === station) ?? top
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const lintel = eye === 'Oval' ? 4 : 3
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  for (const x of [-2, 2]) {
    const post = eye === 'Schlitz' ? 2 : lintel
    for (let y = 1; y <= post; y++) p.cell(x, frame.deck + y, station, stone)
  }
  if (eye === 'Schlitz') p.cell(0, frame.deck + 3, station, stone)
  else for (const x of [-1, 0, 1]) p.cell(x, frame.deck + lintel, station, stone)
  if (eye === 'Oval') p.box(0, frame.deck + 3, station, 0, frame.deck + 3, station, Block.Air)
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Diamond, count: 1 },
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
  p.describe('AugeZ', station)
})
