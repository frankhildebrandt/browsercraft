import { Block, Item } from '../../../../../block-ids'
import { describeRefuge, refugeLanding } from '../../../parts/mountain-refuge'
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
  refugeLanding(p, w, l)
  const { beam } = p.palette
  for (let z = -l - 1; z <= l + 1; z++) {
    const run = z + l + 1
    const y = 3 + Math.floor(run / 2)
    const course = run % 2 === 0 ? tile + p.rotation : flat
    p.box(-w - 1, y - 1, z, w + 1, y - 1, z, beam)
    p.box(-w - 1, y, z, w + 1, y, z, course)
    if (z === -l) p.box(-w, 1, z, w, y - 1, z, flat)
    if (z < -l || z > l) continue
    for (const x of [-w, w]) {
      if (z <= 0) p.box(x, 1, z, x, y - 1, z, timber ? beam : flat)
      if (z === l) p.box(x, 1, z, x, y - 1, z, beam)
    }
  }
  p.box(-w, 3, l, w, 3, l, beam)
  for (const x of [-w, w]) p.cell(x, 2, -1, Block.StoneWindow + (p.rotation + 1) % 2)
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
  p.cell(1, 1, 1, Block.SplitFirewood)

  describeRefuge(p, w, l)
})
