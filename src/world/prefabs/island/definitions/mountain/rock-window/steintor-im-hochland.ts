import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [6, 8, 10] as const
const depths = ['Flach', 'Durchgang', 'Torhaus'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export { ridgeCourse as gateCourse } from '../../../parts/ridge-path'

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
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const { course, top } = ridgePath(p, span, stone, 4)
  const station = gateAt(span)
  const frame = course.find(step => step.z === station) ?? top
  const reach = passageReach(depth)
  const jambs = depth === 'Torhaus' ? [-3, -2, 2, 3] : [-2, 2]

  for (let z = station - reach; z <= station + reach; z++) {
    const deck = course.find(step => step.z === z)?.deck ?? frame.deck
    for (const x of jambs) {
      if (p.ground(x, z) < deck) p.post(x, deck, z, stone)
      for (let y = 1; y <= 4; y++) p.cell(x, deck + y, z, stone)
      if (depth === 'Torhaus') p.cell(x, deck + 5, z, stone)
    }
    for (const x of [-1, 0, 1]) p.cell(x, deck + 4, z, stone)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.SilverIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)
  p.post(4, frame.deck, station, stone)
  p.cell(4, frame.deck + 1, station, Block.SurveyStone)

  p.describe('Räume', reach + 1)
})
