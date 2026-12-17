import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Rennofen', 'Meiler', 'Esse'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.CopperIngot, count: 1 },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Im verlassenen Hüttenplatz fanden zwei Kinder eine unbenutzte Gussform. Statt Metall gossen sie Wachs hinein. So erfuhr das Dorf, wie der verschwundene Glockenknopf ausgesehen hatte.',
    'Den ersten Krug aus jedem Brand bekam hier die Wasserträgerin. Sie wusste vor allen anderen, ob der Ton dicht hielt.',
  ] },
  id: 'kiln-8', name: 'Alter Hüttenplatz', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const { w, l, form, chestX, chestZ } = walledYard(p, forms, 'Ruinengarten')
  p.box(1, 1, -5, 3, 2, -3, Block.SlagBrick)
  p.box(2, 3, -4, 2, form === 'Rennofen' ? 8 : 5, -4, Block.FlemishBrick)
  p.box(1, 3, -4, 3, 3, -3, Block.SlagBrick)
  p.box(-w, 1, -l, -2, 1, -3, Block.Cinder)
  for (let x = 1 - w; x <= -2; x++) {
    p.box(x, 2, -l, x, 2 + Math.abs(x % 3), -l, Block.BasaltBricks)
    p.cell(x, 2, -4, Block.Coal)
  }
  for (const z of [2, 5]) p.box(1 - w, 1, z, 1 - w, 3, z, p.palette.beam)
  p.box(1 - w, 4, 2, 1 - w, 4, 5, p.palette.beam)
  p.box(1 - w, 3, 2, -2, 3, 2, Block.WeatheredBarnBoards)
  p.cell(-2, 1, 4, Block.Bench)

  p.cell(2, 1, -2, Block.Furnace)
  if (form === 'Rennofen') p.box(2, 2, -2, 2, 4, -2, Block.Brick)
  if (form === 'Meiler') p.box(-2, 1, 2, -2, 2, 2, Block.Coal)
  if (form === 'Esse') p.cell(2, 1, -3, Block.Furnace)
  furnishCache(p, chestX, chestZ)
  p.workspot('stock', 0, 1, [chestX, chestZ], 1)
  p.describe('Räume', form === 'Esse' ? 3 : 2)
})
