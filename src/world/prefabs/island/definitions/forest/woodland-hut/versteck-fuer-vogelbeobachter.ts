import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const lengths = [2, 3, 4] as const
const views = ['Schmal', 'Breit', 'Offen'] as const
const covers = ['Laub', 'Farn', 'Kahl'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  p.treasure(x, 1, z, [
    { id: Item.CloudHaws, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 1, z + 1, Block.WoodenSeat)
}

export default definePrefab({
  lore: { stories: [
    'Beim ersten Versuch nieste der Beobachter und verscheuchte den seltenen Vogel. Seine Tochter blieb still sitzen. Den Bericht unterschrieb später nur sie.',
  ] },
  id: 'woodland-hut-2', name: 'Versteck für Vogelbeobachter', family: 'woodland-hut', residents: ['forester'], site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Verstecklänge', lengths)
  const view = p.appearance('Schlitz', views)
  const cover = p.appearance('Tarnung', covers)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const screen = -span - 1

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: span, center: () => 0,
    supported: z => Math.abs(z) === span || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -span; z <= span; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.Boards)
  for (let z = -span; z <= span; z++) for (const side of [-2, 2]) {
    p.cell(side, 0, z, Block.Boards)
    p.cell(side, 1, z, Block.Boards)
    p.cell(side, 2, z, Block.Boards)
  }
  if (view !== 'Offen') for (const x of [-1, 0, 1]) {
    p.cell(x, 0, screen, Block.Boards)
    p.cell(x, 1, screen, Block.Boards)
    const slit = view === 'Breit' || x === 0
    p.cell(x, 2, screen, slit ? Block.Air : Block.Boards)
    p.cell(x, 3, screen, Block.Boards)
  }
  for (const x of [-2, 2]) p.post(x, 3, screen, p.palette.beam)
  if (cover === 'Laub') {
    for (const side of [-2, 2]) p.box(side, 3, -span, side, 3, span, p.palette.beam)
    p.box(-1, 3, -span, 1, 3, span, Block.Leaves)
  }
  if (cover === 'Farn') for (const side of [-3, 3]) p.cell(side, 1, 0, Block.BogFern)
  for (let z = -span; z <= span; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.cell(-1, 1, span, Block.Bench)
  p.post(5, 0, 2, Block.Boards)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -span)
  p.workspot('watch', 0, -span, [0, -span - 4], 1)

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', span)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, 0)
  p.describePoint('Stand', 0, 1, -span)
  p.describePoint('Kisten', 1, 1, -span)
})
