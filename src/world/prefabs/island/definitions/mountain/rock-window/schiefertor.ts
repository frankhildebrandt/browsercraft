import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const counts = ['Eins', 'Zwei'] as const
const jambs = ['Schmal', 'Breit', 'Schwelle'] as const

export { ridgeCourse as slateCourse } from '../../../parts/ridge-path'

/** Gate stations on the path, clear of the entrance. */
export function gateStations(span: number, count: typeof counts[number]): number[] {
  const mid = Math.floor(span / 2)
  if (count === 'Eins') return [mid]
  const near = Math.max(mid + 1, span - 2)
  return near === mid ? [mid] : [1, near]
}

export default definePrefab({
  lore: { stories: [
    'Der erste Träger blieb mit seinem Korb im Tor stecken. Statt den Fels abzuschlagen, teilte er seine Last mit einem Jungen. Von da an zogen sie als Partner über den Pass.',
  ] },
  id: 'rock-window-2', name: 'Schiefertor', family: 'rock-window', site: 'mountain',
  profile: { width: 5, length: 6, height: 8, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const count = p.appearance('Tore', counts)
  const jamb = p.appearance('Laibung', jambs)
  const stone = Block.SlateAshlar
  const { archDeck, top } = ridgePath(p, span, stone)
  const stations = gateStations(span, count)
  const postTop = jamb === 'Schwelle' ? 2 : 3

  for (const z of stations) {
    const deck = archDeck(z)
    for (const x of jamb === 'Breit' ? [-3, -2, 2, 3] : [-2, 2]) {
      p.post(x, deck + postTop, z, stone)
      if (jamb === 'Schwelle') p.cell(x, deck + 3, z, Block.SlateRoof)
    }
    for (const x of [-1, 0, 1]) p.cell(x, deck + 3, z, stone)
    for (const x of [-2, 2]) {
      p.box(x, deck + 4, z, x, deck + 5, z, Block.BlueSlate)
      p.box(x, deck + 4, z - 1, x, deck + 4, z + 1, Block.BlueSlate)
      p.cell(x, deck + 6, z, Block.SlateRoof + (p.rotation + (x < 0 ? 1 : 3)) % 4)
    }
    p.box(-1, deck + 4, z, 1, deck + 4, z, Block.BlueSlate)
    if (jamb === 'Schwelle') for (const x of [-2, 2]) p.cell(x, deck, z, stone)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Crystal, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', stations.length)
})
