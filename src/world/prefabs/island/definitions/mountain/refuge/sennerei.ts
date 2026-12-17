import { Block, Item } from '../../../../../block-ids'
import { describeRefuge, refugeShell } from '../../../parts/mountain-refuge'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const lengths = [5, 7] as const
const roofs = ['Schindeln', 'Lärche', 'Schiefer'] as const
const kettles = ['Keiner', 'Einer', 'Zwei'] as const
const shelves = ['Drei', 'Fünf'] as const

/** Half-width of an odd dairy span. */
export function dairyHalf(span: number) { return (span - 1) / 2 }

export default definePrefab({
  lore: { stories: [
    'In der Sennerei stand ein runder Käse mit einem tiefen Einschnitt. Die Sennerin hatte die Hälfte einem Flüchtling versprochen. Er kam nach Jahren wieder und bekam einen ganzen.',
  ] },
  id: 'refuge-4', name: 'Sennerei', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Länge', lengths)
  const roof = p.appearance('Dach', roofs)
  const kettle = p.appearance('Kessel', kettles)
  const shelf = p.appearance('Regale', shelves)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = dairyHalf(span)
  const l = dairyHalf(depth)
  const timber = roof !== 'Schiefer'
  const tile = roof === 'Lärche' ? Block.LarchRoof : roof === 'Schiefer' ? Block.SlateRoof : Block.OakRoof
  const flat = roof === 'Schiefer' ? Block.SlateAshlar : roof === 'Lärche' ? Block.LarchLog : p.palette.wood
  const left = 1 - w
  const right = w - 1
  refugeShell(p, { halfWidth: w, halfLength: l, tile, flatCourse: flat, timber, repaired: roof === 'Schindeln', cross: true })
  for (const side of [-1, 1]) {
    p.box(side, 1, l, side * (w - 1), 2, l, p.palette.wood)
    p.cell(side, 2, l, Block.AlpineShutterWindow + p.rotation % 2)
    p.cell(side * w, 2, 0, Block.BirchWindow + (p.rotation + 1) % 2)
  }
  p.box(1 - w, 1, l + 1, -1, 1, l + 1, Block.WoodPaneling)
  p.cell(-1, 2, l + 1, Block.CeramicJug)
  p.cell(0, 2, -l, Block.AlpineShutterWindow + p.rotation % 2)
  for (const z of [1 - l, 0, 1]) p.cell(left, 1, z, Block.CeramicJug)
  if (shelf === 'Fünf') for (const z of [1 - l, 0]) p.cell(left, 2, z, Block.CeramicJug)
  if (kettle !== 'Keiner') {
    p.cell(right, 1, 1 - l, Block.Campfire)
    p.box(right, 3, 1 - l, right, 6, 1 - l, p.palette.stone)
  }
  if (kettle === 'Zwei') {
    p.cell(left, 1, 1 - l, Block.Campfire)
    p.box(left, 3, 1 - l, left, 6, 1 - l, p.palette.stone)
  }
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(right, 2, 1, Block.GlowMoss)
  p.treasure(1, 1, 0, [
    { id: Item.GreyBarley, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(right, 1, 1, Block.WickerBlock)

  describeRefuge(p, w, l)
})
