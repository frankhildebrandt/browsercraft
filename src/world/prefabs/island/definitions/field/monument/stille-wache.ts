import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Glocke', 'Bankwacht', 'Gitterhof'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 1 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.MourningBell, count: 1 },
    { id: Item.Crystal, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Unser stiller Wächter trug einst eine Glocke. Nachts nahm ihn ein Junge beim Wort und schlief zu seinen Füßen. Am Morgen gab ihm der wirkliche Wächter eine Decke.',
  ] },
  id: 'monument-6', name: 'Stille Wache', family: 'monument', site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const { w, l, form, chestX, chestZ } = walledYard(p, forms, 'Hof')
  p.cell(0, 0, 0, Block.CompassMosaic)
  for (const x of [-2, 2]) {
    p.box(x, 1, 2 - l, x, 6, 2 - l, p.palette.beam)
    p.box(x, 1, 1 - l, x, 2, 1 - l, Block.CutStone)
    p.box(x, 1, 3 - l, x, 2, 3 - l, Block.CutStone)
  }
  p.box(-3, 7, 2 - l, 3, 7, 2 - l, p.palette.beam)
  p.box(-2, 8, 1 - l, 2, 8, 3 - l, Block.BlueSlate)
  p.box(-1, 9, 1 - l, 1, 9, 3 - l, Block.BlueSlate)
  p.box(0, 5, 2 - l, 0, 6, 2 - l, Block.IronBridgeHanger)
  p.cell(0, 4, 2 - l, Block.MourningBell)
  for (const x of [1 - w, w - 1]) {
    p.box(x, 1, 2, x, 1, l - 2, Block.WoodenSeat)
    p.cell(x, 1, l - 1, Block.StonePlanter)
  }

  p.cell(-2, 1, 2, Block.CeramicJug)
  if (form === 'Glocke') {
    p.cell(2, 1, 2, Block.CutStone)
    p.cell(2, 2, 2, Block.MourningBell)
  } else if (form === 'Bankwacht') {
    p.cell(2, 1, 2, Block.WoodenSeat)
    p.cell(2, 1, 3, Block.CeramicJug)
  } else {
    for (const z of [2, 3]) p.cell(2, 1, z, Block.IronFence)
    p.cell(2, 2, 2, Block.MourningBell)
  }
  furnishCache(p, chestX, chestZ)
  p.describe('Räume', form === 'Gitterhof' ? 3 : 2)
})
