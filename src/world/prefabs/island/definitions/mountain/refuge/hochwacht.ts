import { Block, Item } from '../../../../../block-ids'
import { refugeShell } from '../../../parts/mountain-refuge'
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
  refugeShell(p, {
    halfWidth: w, halfLength: l, tile: Block.SlateRoof, flatCourse: Block.SlateAshlar,
    timber: false, repaired: watch === 'Hoch',
  })
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  for (let y = 1; y <= rise; y++) p.cell(w, y, l + 1, Block.GraniteAshlar)
  p.cell(w, rise + 1, l + 1, signal)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(w - 1, 2, 1, Block.GlowMoss)
  p.cell(1 - w, 1, 0, Block.SurveyStone)
  p.treasure(1, 1, 0, [
    { id: Item.TitaniumIngot, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, 0, Block.FreightCrate)

  p.describe('Hofbreite', span)
  p.describe('Hoflänge', depth)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', l)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 0)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 0)
})
