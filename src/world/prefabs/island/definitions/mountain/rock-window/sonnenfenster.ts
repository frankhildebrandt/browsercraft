import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const rays = ['Vier', 'Acht', 'Kranz'] as const
const stones = ['Kalk', 'Marmor', 'Sonnenstein'] as const

export interface SunStep { z: number, deck: number, kind: 'gang' | 'stufe' }

/** Follow the ridge through the sun window. The deck climbs at most one block and never drops. */
export function sunCourse(span: number, ground: (z: number) => number): SunStep[] {
  const steps: SunStep[] = []
  let deck = ground(span) + 1
  for (let i = 0; i <= span; i++) {
    const before = deck
    const z = span - i
    if (ground(z) + 1 > deck) deck += 1
    steps.push({ z, deck, kind: deck > before ? 'stufe' : 'gang' })
  }
  return steps
}

/** The sun window stands clear of the entrance. */
export function sunAt(span: number): number {
  return Math.floor(span / 2)
}

export default definePrefab({
  lore: { stories: [
    'Ein Maler wartete drei Wochen auf das Licht im Sonnenfenster. Als es kam, lieh er seinen Platz einer alten Frau. Das Bild malte er später aus ihrer Beschreibung.',
  ] },
  id: 'rock-window-6', name: 'Sonnenfenster', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 12, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const ray = p.appearance('Strahlen', rays)
  const stoneName = p.appearance('Stein', stones)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const course = sunCourse(span, z => p.ground(0, z))
  const top = course[course.length - 1]
  const station = sunAt(span)
  const frame = course.find(step => step.z === station) ?? top
  const stone = stoneName === 'Sonnenstein' ? Block.SunstoneBrick : stoneName === 'Marmor' ? Block.MarbleTiles : Block.LimestoneAshlar
  const stair = Block.OakStairs + ((p.rotation + 2) % 4)
  const deck = frame.deck

  for (const step of course) {
    for (const x of [-1, 0, 1]) {
      if (p.ground(x, step.z) < step.deck) p.post(x, step.deck - 1, step.z, stone)
      if (x === 0 && step.kind === 'stufe') p.cell(x, step.deck, step.z, stair)
      else p.cell(x, step.deck, step.z, stone)
      p.box(x, step.deck + 1, step.z, x, step.deck + 3, step.z, Block.Air)
    }
  }
  for (const x of [-2, 2]) {
    if (p.ground(x, station) < deck) p.post(x, deck, station, stone)
    for (let y = 1; y <= 4; y++) p.cell(x, deck + y, station, stone)
  }
  for (const x of [-1, 0, 1]) p.cell(x, deck + 4, station, stone)
  p.cell(0, deck + 5, station, Block.Sunlens)
  if (ray !== 'Kranz') {
    for (const x of [-3, 3]) p.cell(x, deck + 2, station, stone)
    p.cell(0, deck + 6, station, stone)
  }
  if (ray === 'Acht') {
    for (const x of [-3, 3]) {
      p.cell(x, deck + 1, station, stone)
      p.cell(x, deck + 4, station, stone)
    }
  }
  if (ray === 'Kranz') {
    for (const x of [-3, 3]) for (let y = 2; y <= 4; y++) p.cell(x, deck + y, station, stone)
    for (const x of [-2, 2]) p.cell(x, deck + 5, station, stone)
  }
  if (sealed) p.cell(0, course[0].deck + 1, course[0].z, Block.OakGate + p.rotation % 2)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Sunpods, count: 1 },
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
