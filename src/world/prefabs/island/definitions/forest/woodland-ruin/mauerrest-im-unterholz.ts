import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [5, 7, 9] as const
const rests = ['Stück', 'Beidseitig', 'Winkel'] as const
const heights = ['Niedrig', 'Hoch'] as const
const growths = ['Farn', 'Wurzel', 'Moos'] as const

/** Cells of the ruined wall, always clear of the center path. */
export function remnantCells(length: number, rest: typeof rests[number], high: boolean): { x: number, z: number, top: number }[] {
  const cells: { x: number, z: number, top: number }[] = []
  const sides = rest === 'Stück' ? [2] : [2, -2]
  for (const x of sides) {
    for (let z = 1 - length; z <= length - 1; z++) {
      if (z !== 0 && Math.abs(z) % 2 === 1) continue
      cells.push({ x, z, top: high && z === 0 ? 2 : 1 })
    }
  }
  if (rest === 'Winkel') {
    cells.push({ x: 2, z: -1, top: 1 })
    cells.push({ x: 3, z: 0, top: 1 })
    cells.push({ x: 3, z: -1, top: 1 })
  }
  return cells
}

export default definePrefab({
  lore: { stories: [
    'Ein Kind fand im Mauerrest eine verborgene Nische voll Haselnüsse. Seine Mutter erkannte die Vorratskammer ihrer Kindheit. Sie legten frische Nüsse für den nächsten Gast hinein.',
  ] },
  id: 'woodland-ruin-3', name: 'Mauerrest im Unterholz', family: 'woodland-ruin', site: 'forest',
  profile: { width: 5, length: 5, height: 5, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const span = p.appearance('Wegelänge', spans)
  const rest = p.appearance('Rest', rests)
  const high = p.appearance('Höhe', heights) === 'Hoch'
  const growth = p.appearance('Bewuchs', growths)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const coat = growth === 'Farn' ? Block.BogFern : growth === 'Wurzel' ? Block.RootWicker : Block.GlowMoss

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.MossCobble)
  for (const cell of remnantCells(l, rest, high)) {
    p.cell(cell.x, 0, cell.z, Block.MossCobble)
    for (let y = 1; y <= cell.top; y++) p.cell(cell.x, y, cell.z, Block.MossCobble)
  }
  for (const x of rest === 'Stück' ? [2] : [2, -2]) p.cell(x, high ? 3 : 2, 0, coat)
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, l, Block.OakGate + p.rotation % 2)
  p.treasure(1, 1, -l, [
    { id: Item.ThornPear, count: 1 + Math.floor(p.roll(61, 1, -l) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -l, Block.FreightCrate)
  p.post(4, 0, 1, Block.MossCobble)
  p.cell(4, 1, 1, Block.GlowMoss)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', rest === 'Stück' ? 1 : 2)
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
