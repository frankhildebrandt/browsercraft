import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [5, 7, 9] as const
const bows = ['Eins', 'Zwei', 'Drei'] as const
const growths = ['Efeu', 'Wurzeln', 'Moos'] as const

/** Place the arches inside the walk, clear of both ends. */
export function archSites(length: number, bow: typeof bows[number]): number[] {
  if (bow === 'Eins') return [0]
  if (bow === 'Zwei') return length >= 3 ? [-2, 2] : [-1, 1]
  return length >= 4 ? [-2, 0, 2] : [-1, 0, 1]
}

export default definePrefab({
  lore: { stories: [
    'Durch den Bogen wuchsen zwei junge Stämme. Der letzte Maurer band sie als Geländer zusammen. So konnten selbst nach dem Einsturz noch Menschen denselben Weg benutzen.',
  ] },
  id: 'woodland-ruin-1', name: 'Eingewachsener Wegebogen', family: 'woodland-ruin', site: 'forest',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const span = p.appearance('Wegelänge', spans)
  const bow = p.appearance('Bögen', bows)
  const growth = p.appearance('Bewuchs', growths)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const sites = archSites(l, bow)
  const coat = growth === 'Efeu' ? Block.WallIvy + p.rotation : growth === 'Wurzeln' ? Block.RootWicker : Block.GlowMoss

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.MossCobble)
  for (const z of sites) {
    for (const x of [-2, 2]) {
      p.post(x, 2, z, Block.MossCobble)
      p.cell(x, 3, z, Block.MossCobble)
      p.cell(x, 4, z, coat)
    }
    for (const x of [-1, 0, 1]) p.cell(x, 3, z, Block.MossCobble)
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.treasure(1, 1, -l, [
    { id: Item.Duskberries, count: 1 + Math.floor(p.roll(61, 1, -l) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -l, Block.FreightCrate)
  p.post(4, 0, 0, Block.MossCobble)
  p.cell(4, 1, 0, Block.GlowMoss)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', sites.length)
  p.describe('LaufY', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', l)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', -l)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -l)
})
