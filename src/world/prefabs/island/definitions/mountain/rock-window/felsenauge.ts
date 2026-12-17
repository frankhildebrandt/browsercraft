import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const eyes = ['Rund', 'Oval', 'Schlitz'] as const
const stones = ['Granit', 'Basalt', 'Schiefer'] as const

export { ridgeCourse as eyeCourse } from '../../../parts/ridge-path'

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
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
  const { archDeck, top } = ridgePath(p, span, stone)
  const station = eyeAt(span)
  const deck = archDeck(station)
  const lintel = eye === 'Oval' ? 4 : 3

  for (const x of [-2, 2]) {
    p.post(x, deck + lintel, station, stone)
    if (eye === 'Schlitz') p.cell(x / 2, deck + 3, station, Block.TideLimestone)
  }
  if (eye === 'Schlitz') p.cell(0, deck + 3, station, stone)
  else for (const x of [-1, 0, 1]) p.cell(x, deck + lintel, station, stone)
  for (const side of [-1, 1]) {
    const x = side * 3
    p.post(x, deck + lintel - 1, station, stone)
    for (const dz of [-1, 1]) {
      p.post(x, deck + (side === dz ? 2 : 1), station + dz, stone)
      p.post(side * 2, deck + 1, station + dz, stone)
    }
  }
  p.box(-2, deck + lintel + 1, station, 1, deck + lintel + 1, station, stone)
  p.cell(-2, deck + lintel + 2, station, Block.MossCobble)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Diamond, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 1)
  p.describe('AugeZ', station)
})
