import { Block, Item } from '../../../../../block-ids'
import { refugeShell } from '../../../parts/mountain-refuge'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const lengths = [5, 7] as const
const roofs = ['Schiefer', 'Holz', 'Basalt'] as const
const screens = ['Offen', 'Links', 'Rechts'] as const

/** Half-width of an odd shelter span. */
export function shelterHalf(span: number) { return (span - 1) / 2 }

export default definePrefab({
  lore: { stories: [
    'Ein loses Schieferstück pfiff vor jedem Nordwind. Der Dachdecker wollte es befestigen. Die Hirten baten ihn, den zuverlässigsten Wetterboten des Hangs an seinem Platz zu lassen.',
  ] },
  id: 'refuge-2', name: 'Schieferunterstand', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Länge', lengths)
  const roof = p.appearance('Dach', roofs)
  const screen = p.appearance('Blende', screens)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = shelterHalf(span)
  const l = shelterHalf(depth)
  const timber = roof === 'Holz'
  const tile = roof === 'Basalt' ? Block.BasaltRoof : roof === 'Holz' ? Block.OakRoof : Block.SlateRoof
  const flat = roof === 'Basalt' ? Block.BasaltBricks : roof === 'Holz' ? p.palette.wood : Block.SlateAshlar
  refugeShell(p, { halfWidth: w, halfLength: l, tile, flatCourse: flat, timber, repaired: roof === 'Schiefer' })
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  if (screen === 'Links') p.box(1 - w, 1, l, -1, 2, l, Block.SlateAshlar)
  if (screen === 'Rechts') p.box(1, 1, l, w - 1, 2, l, Block.SlateAshlar)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(1 - w, 1, 1 - l, Block.WoodenSeat)
  p.cell(1 - w, 2, 0, Block.GlowMoss)
  p.cell(w - 1, 1, 1 - l, Block.CeramicJug)
  p.treasure(1, 1, 0, [
    { id: Item.SlopePlums, count: 1 },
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
