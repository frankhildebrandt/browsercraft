import { Block, Item } from '../../../../../block-ids'
import { describeRefuge, watchDeck } from '../../../parts/mountain-refuge'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const lengths = [5, 7] as const
const watches = ['Niedrig', 'Mittel', 'Hoch'] as const
const signals = ['Fahne', 'Feuer', 'Linse'] as const

/** Half-width of an odd watch span. */
export function watchHalf(span: number) { return (span - 1) / 2 }

export function watchRise(name: typeof watches[number]) {
  if (name === 'Hoch') return 8
  if (name === 'Mittel') return 6
  return 4
}

export function signalBlock(name: typeof signals[number]) {
  if (name === 'Feuer') return Block.Campfire
  if (name === 'Linse') return Block.Sunlens
  return Block.CobaltVane
}

export default definePrefab({
  lore: { stories: [
    'Die Hochwacht meldete dreimal Rauch und dreimal fand man nur Nebel. Beim vierten Mal lief die Botin trotzdem los. Diesmal stand wirklich ein Dach in Flammen.',
  ] },
  id: 'refuge-8', name: 'Hochwacht', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Länge', lengths)
  const watch = p.appearance('Mast', watches)
  const signalName = p.appearance('Signal', signals)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = watchHalf(span)
  const l = watchHalf(depth)
  const rise = watchRise(watch)
  const signal = signalBlock(signalName)
  watchDeck(p, w, l, p.palette.wood)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, 2, 0, Block.SlateAshlar)
    p.box(x, 5, -l, x, 5, l, Block.LarchFence)
    p.box(x, 5, -l, x, 7, -l, p.palette.beam)
    p.box(x, 5, 0, x, 7, 0, p.palette.beam)
    p.box(x, 1, l, x - Math.sign(x), 1, l, p.palette.wood)
  }
  for (const z of [-l, l]) p.box(-w, 5, z, w, 5, z, Block.LarchFence)
  p.box(-w, 8, -l, w, 8, 0, Block.BlueSlate)
  p.box(-w + 1, 5, 1, -1, 5, 1, Block.WoodenSeat)
  p.cell(w - 1, 5, 0, Block.ChartPlinth)
  p.cell(0, 2, -l, Block.OakWindow + p.rotation % 2)
  for (let y = 1; y <= rise; y++) p.cell(w, y, l + 1, Block.GraniteAshlar)
  p.cell(w, rise + 1, l + 1, signal)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(w - 1, 1, 1, Block.WoodPaneling)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  p.cell(1 - w, 1, 0, Block.SurveyStone)
  p.treasure(1, 1, 0, [
    { id: Item.TitaniumIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 1, -1, Block.RopeCoil)

  describeRefuge(p, w, l)
})
