import { Block, Item } from '../../../../../block-ids'
import { describeRefuge, refugeLanding } from '../../../parts/mountain-refuge'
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
  refugeLanding(p, w, l)
  const { beam, wood } = p.palette
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, 3, l, wood)
    p.box(x, 2, 1 - l, x, 2, l - 1, Block.AmberAbbeyWindow + (p.rotation + 1) % 2)
    for (const z of [-l, l]) p.box(x, 1, z, x, 4, z, beam)
  }
  p.box(1 - w, 1, -l, w - 1, 3, -l, wood)
  p.box(-w, 3, l, w, 3, l, beam)
  for (const side of [-1, 1]) {
    p.box(side, 1, l, side * (w - 1), 2, l, wood)
    p.cell(side, 2, l, Block.AmberAbbeyWindow + p.rotation % 2)
  }
  p.box(-w - 1, 4, -l, w + 1, 4, l, Block.OxidizedCopper)
  p.box(-w, 4, -l - 1, w, 4, l + 1, Block.OxidizedCopper)
  p.box(-1, 4, -1, 1, 5, 1, Block.AmberAbbeyWindow + p.rotation % 2)
  p.box(-1, 6, -1, 1, 6, 1, Block.CopperPanel)
  p.box(0, 4, 0, 0, 6, 0, p.palette.beam)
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

  describeRefuge(p, w, l)
})
