import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Meiler', 'Grube', 'Kammer'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.CeramicJug, count: 1 },
    { id: Item.Shovel, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Der Feldofen war noch warm, als der Regen die Ernte einholte. Die Bauern trockneten darin ihr Saatkorn. Im Frühjahr bekam der Brenner das erste Brot.',
  ] },
  id: 'kiln-1', name: 'Feldbrennofen', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const { w, l, form, chestX, chestZ } = walledYard(p, forms, 'Sockel')
  const height = form === 'Meiler' ? 5 : 3
  p.box(1, 1, -5, 3, 2, -3, Block.Brick)
  p.box(1, 3, -4, 3, 3, -4, Block.Terracotta)
  p.box(2, 3, -4, 2, height, -4, Block.Brick)
  for (const x of [-w + 1, -1]) p.box(x, 1, 4, x, 3, 4, p.palette.beam)
  p.box(1 - w, 4, 3, -1, 4, l - 1, Block.CanvasOchre)
  p.box(1 - w, 1, 3, -3, 1, 3, Block.SplitFirewood)
  if (form === 'Grube') {
    p.box(2, 0, 2, w - 1, 0, 4, Block.Cinder)
    p.box(2, 1, 4, w - 1, 1, 4, Block.Brick)
  }
  if (form === 'Kammer') p.box(1, 3, -5, 3, 3, -2, Block.Brick)

  p.cell(2, 1, -3, Block.Furnace)
  p.cell(-2, 1, 3, Block.CeramicJug)
  if (form === 'Meiler') p.box(2, 2, -3, 2, 4, -3, Block.Brick)
  if (form === 'Grube') p.cell(2, 0, 2, Block.Cinder)
  if (form === 'Kammer') p.box(2, 1, -2, 2, 2, -2, Block.Brick)
  furnishCache(p, chestX, chestZ)
  p.workspot('stock', 0, 1, [chestX, chestZ], 1)
  p.describe('Räume', form === 'Kammer' ? 3 : 2)
})
