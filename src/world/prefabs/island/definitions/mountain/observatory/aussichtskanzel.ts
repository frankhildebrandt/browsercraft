import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const rails = ['Eisen', 'Stein', 'Messing'] as const
const views = ['Linse', 'Fahne', 'Bank'] as const

/** Half-width of an odd pulpit span. */
export function pulpitHalf(span: number) { return (span - 1) / 2 }

export function railBlock(name: typeof rails[number]) {
  if (name === 'Stein') return Block.StoneFence
  if (name === 'Messing') return Block.CopperFence
  return Block.IronFence
}

export function viewBlock(name: typeof views[number]) {
  if (name === 'Fahne') return Block.CobaltVane
  if (name === 'Bank') return Block.UpholsteredBench
  return Block.Sunlens
}

export default definePrefab({
  lore: { stories: [
    'Der Aufseher verlangte auf der Kanzel ein Schweigegeld für den schönsten Blick. Ein Mädchen malte die Aussicht von unten und hängte das Bild an sein Tor. Am nächsten Tag war die Kanzel frei.',
    'Die erste Sternkarte zeichnete hier ein Kind. Ein Tintenklecks wurde zum Sternbild der dicken Henne. So heißt es bei uns heute noch.',
  ] },
  id: 'observatory-4', name: 'Aussichtskanzel', family: 'observatory', residents: ['stargazer'], site: 'mountain',
  profile: { width: 5, length: 9, height: 5, groundProbeReach: 8, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const railName = p.appearance('Geländer', rails)
  const viewName = p.appearance('Ausblick', views)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = pulpitHalf(span)
  const rail = railBlock(railName)
  const view = viewBlock(viewName)
  const stone = p.palette.stone
  const door = 4
  p.foundation(w, door + 1, stone, -1)
  p.box(-w, 1, -1, w, 4, door + 1, Block.Air)
  p.box(-w, 0, -1, w, 0, door, Block.SlateAshlar)
  p.box(-w, 1, -1, w, 3, -1, stone)
  p.box(-w, 1, 0, -w, 1, door, rail)
  p.box(w, 1, 0, w, 1, door, rail)
  p.box(-w, 1, door, -2, 1, door, rail)
  p.box(2, 1, door, w, 1, door, rail)
  p.box(-1, 1, door, 1, 3, door + 1, Block.Air)
  p.cell(0, 4, -1, view)
  p.cell(-2, 1, 2, Block.UpholsteredBench)
  p.cell(1 - w, 1, 0, stone)
  p.cell(1 - w, 2, 0, Block.GlowMoss)
  if (sealed) p.cell(0, 1, door, Block.OakGate + p.rotation % 2)
  p.box(-1, 0, door + 1, 1, 0, door + 1, stone)
  approach(p, door + 2)
  p.treasure(w - 1, 1, 2, [
    { id: Item.Sunprism, count: span === 7 ? 2 : 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(w - 1, 2, 2, Block.FreightCrate)

  p.describe('Hofbreite', span)
  p.describe('Hoflänge', door + 2)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', door)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 2)
  p.describe('KistenX', w - 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 2)
  p.describe('MoosX', 1 - w)
  p.describe('MoosY', 2)
  p.describe('MoosZ', 0)
})
