import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Grube', 'Rost', 'Schacht'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Shovel, count: 1 },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Die Aschenkehrerin siebte einmal einen winzigen Ring aus. Die Besitzerin hatte den Ofen längst aufgegeben. Zum Dank trug sie danach jeden Winter selbst einen Eimer Asche hinaus.',
  ] },
  id: 'kiln-6', name: 'Aschekammer', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const { w, l, form, chestX, chestZ } = walledYard(p, forms, 'Mauer')
  for (const side of [-1, 1]) {
    p.box(2 * side, 1, -l, side * w, 3, -3, Block.SlagBrick)
    p.box(2 * side, 4, -l, side * w, 4, -3, Block.GraphiteClinker)
    p.cell(side * 2, 1, -3, Block.Furnace)
    p.box(3 * side, 5, -4, 3 * side, side === 1 ? 8 : 6, -4, Block.BasaltBricks)
  }
  p.box(-w, 4, -l, w, 4, -5, Block.BlueSlate)
  p.box(1 - w, 5, -l, w - 1, 5, -5, Block.BlueSlate)
  if (form === 'Rost') p.box(-1, 0, -4, 1, 0, -3, Block.CopperGrille)
  if (form === 'Grube') p.box(2, 0, 2, 3, 0, 4, Block.Cinder)

  p.cell(-2, 1, 2, Block.Coal)
  p.cell(-2, 2, 2, Block.Coal)
  p.cell(1, 1, 2, Block.Emberstone)
  if (form === 'Grube') p.cell(2, 0, 1, Block.Cinder)
  if (form === 'Rost') for (const x of [-2, 2]) p.cell(x, 1, -2, Block.CopperGrille)
  if (form === 'Schacht') p.box(2, 1, -2, 2, 4, -2, Block.Brick)
  furnishCache(p, chestX, chestZ)
  p.workspot('stock', 0, 1, [chestX, chestZ], 1)
  p.describe('Räume', form === 'Schacht' ? 3 : 2)
})
