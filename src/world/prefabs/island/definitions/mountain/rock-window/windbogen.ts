import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const kinds = ['Niedrig', 'Hoch', 'Doppelt'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export { ridgeCourse as windCourse } from '../../../parts/ridge-path'

/** Arch stations on the path, clear of the entrance. */
export function archStations(span: number, kind: typeof kinds[number]): number[] {
  const mid = Math.floor(span / 2)
  if (kind !== 'Doppelt') return [mid]
  const near = Math.max(mid + 1, span - 2)
  return near === mid ? [mid] : [1, near]
}

/** Keystone height above the deck. The opening under it stays clear. */
export function keystoneRise(kind: typeof kinds[number]): number {
  return kind === 'Hoch' ? 6 : 4
}

export default definePrefab({
  lore: { stories: [
    'Der Windbogen summte so tief, dass die Schafe still wurden. Die Hirtin wartete den Ton ab, ehe sie weitertrieb. Kurz darauf schüttete ein Hagelsturm den Weg weiß.',
  ] },
  id: 'rock-window-5', name: 'Windbogen', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 14, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const kind = p.appearance('Bogen', kinds)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const { course, top } = ridgePath(p, span, stone)
  const stations = archStations(span, kind)
  const spring = kind === 'Hoch' ? 5 : 3
  const key = keystoneRise(kind)

  for (const z of stations) {
    const deck = course.find(step => step.z === z)?.deck ?? top.deck
    for (const x of [-2, 2]) {
      if (p.ground(x, z) < deck) p.post(x, deck, z, stone)
      for (let y = 1; y <= spring; y++) p.cell(x, deck + y, z, stone)
    }
    for (const x of [-1, 1]) p.cell(x, deck + spring, z, stone)
    if (kind === 'Hoch') for (const x of [-1, 1]) p.cell(x, deck + 4, z, stone)
    for (const x of [-1, 1]) p.box(x, deck + spring, z, x, deck + key, z, stone)
    p.cell(0, deck + key, z, stone)
    for (const side of [-1, 1]) {
      p.box(side * 2, deck + spring, z, side * 4, deck + spring, z, p.palette.beam)
      p.box(side * 4, deck + spring - 2, z, side * 4, deck + spring - 1, z, Block.WindCloth)
      p.cell(side * 3, deck + spring - 1, z, Block.WindCloth)
    }
    p.cell(0, deck + key + 1, z, Block.CobaltVane)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Windgrain, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', stations.length)
})
