import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const counts = ['Eins', 'Zwei', 'Drei'] as const
const crowns = ['Glatt', 'Sims', 'Giebel'] as const

export { ridgeCourse as chalkCourse } from '../../../parts/ridge-path'

/** Window stations on the path, clear of the entrance. */
export function windowStations(span: number, count: typeof counts[number]): number[] {
  const mid = Math.floor(span / 2)
  if (count === 'Eins') return [mid]
  if (count === 'Zwei') {
    const near = Math.max(mid + 1, span - 2)
    return near === mid ? [mid] : [1, near]
  }
  if (span <= 4) return [1, 2, 3]
  if (span === 6) return [1, 3, 5]
  return [2, 4, 6]
}

export default definePrefab({
  lore: { stories: [
    'Am Kalkfenster waren die Ränder geschwärzt. Hier kochte eine Familie früher ihren Kaffee und schaute dabei hinüber zum verlorenen Hof. Ihr Enkel fand den Platz am Ruß wieder.',
  ] },
  id: 'rock-window-4', name: 'Kalkfenster', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 12, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const count = p.appearance('Fenster', counts)
  const crown = p.appearance('Krone', crowns)
  const stone = Block.LimestoneAshlar
  const { archDeck, top } = ridgePath(p, span, stone)
  const stations = windowStations(span, count)

  for (const z of stations) {
    const deck = archDeck(z)
    for (const x of [-2, 2]) {
      if (p.ground(x, z) < deck) p.post(x, deck, z, stone)
      for (let y = 1; y <= 3; y++) p.cell(x, deck + y, z, stone)
    }
    for (const x of [-1, 0, 1]) p.cell(x, deck + 3, z, stone)
    for (const x of [-3, 3]) {
      p.post(x, deck + 1, z, Block.Chalk)
      p.post(x, deck, z + 1, Block.Chalk)
      p.cell(x, deck + 1, z + 1, Block.FossilRib)
    }
    if (crown === 'Sims') for (const x of [-3, 3]) p.cell(x, deck + 2, z, stone)
    if (crown === 'Giebel') {
      for (const x of [-1, 1]) p.cell(x, deck + 4, z, stone)
      p.box(-1, deck + 5, z, 1, deck + 5, z, stone)
    }
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Glass, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', stations.length)
})
