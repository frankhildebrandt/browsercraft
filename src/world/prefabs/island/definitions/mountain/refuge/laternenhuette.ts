import { Block, Item } from '../../../../../block-ids'
import { refugeShell } from '../../../parts/mountain-refuge'
import { definePrefab } from '../../../prefab-design'

const widths = [5, 7] as const
const lengths = [5, 7] as const
const lights = ['Kupfer', 'Papier', 'Quarz'] as const
const counts = ['Eine', 'Drei', 'Fünf'] as const

/** Half-width of an odd lantern-hut span. */
export function lanternHalf(span: number) { return (span - 1) / 2 }

export function lanternBlock(name: typeof lights[number]) {
  if (name === 'Papier') return Block.PaperLantern
  if (name === 'Quarz') return Block.QuartzLantern
  return Block.CopperLantern
}

export default definePrefab({
  lore: { stories: [
    'An der Laternenhütte füllte jeder Gast den Docht für seinen Nachfolger auf. Im schwersten Winter kam wochenlang niemand. Die Sennerin ging trotzdem jeden Abend hinauf.',
  ] },
  id: 'refuge-7', name: 'Laternenhütte', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 9, faceUphill: 'back', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Breite', widths)
  const depth = p.appearance('Länge', lengths)
  const light = p.appearance('Licht', lights)
  const count = p.appearance('Laternen', counts)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = lanternHalf(span)
  const l = lanternHalf(depth)
  const lamp = lanternBlock(light)
  const left = 1 - w
  const right = w - 1
  refugeShell(p, { halfWidth: w, halfLength: l, tile: Block.OakRoof, flatCourse: p.palette.wood, timber: true, repaired: light === 'Kupfer' })
  for (let z = l + 2; z <= l + 8; z++) {
    const tread = l + 2 - z
    for (const x of [0, 1]) p.box(x, tread + 1, z, x, tread + 4, z, Block.Air)
  }
  p.cell(0, 7, 0, lamp)
  if (count !== 'Eine') for (const x of [-1, 1]) p.cell(x, 7, 0, lamp)
  if (count === 'Fünf') for (const z of [-1, 1]) p.cell(0, 7, z, lamp)
  p.cell(right, 1, l + 1, lamp)
  if (count !== 'Eine') p.cell(left, 1, l + 1, lamp)
  if (count !== 'Eine') p.cell(left, 2, 0, lamp)
  if (count === 'Fünf') {
    p.cell(left, 2, 1 - l, lamp)
    p.cell(right, 2, 1 - l, lamp)
  }
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.cell(right, 2, 1, Block.GlowMoss)
  p.treasure(1, 1, 0, [
    { id: Item.CopperIngot, count: 1 },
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
