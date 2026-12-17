import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Stehend', 'Gestürzt', 'Sockel'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 1 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.Terracotta, count: 2 + Math.floor(p.roll(62, x, z) * 3) },
    { id: Item.Crystal, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Dem roten Standbild ging im Frost ein Arm verloren. Statt ihn zu ersetzen, hängten die Kinder Mäntel über die Schultern. Im nächsten Winter blieb für jeden Bedürftigen einer hängen.',
  ] },
  id: 'monument-3', name: 'Roter Torso', family: 'monument', site: 'field',
  profile: { width: 5, length: 7, height: 7, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const { w, l, form, chestX, chestZ } = walledYard(p, forms, 'Ruinengarten')
  for (let x = -w + 1; x <= w - 1; x++) {
    const high = 6 - Math.abs(x)
    p.box(x, 1, 1 - l, x, high, 1 - l, Block.RedClay)
    p.cell(x, high, 1 - l, Block.GlazedTerracotta)
    if (Math.abs(x) > 1) p.box(x, 1, 2 - l, x, Math.max(1, high - 2), 2 - l, Block.Terracotta)
  }
  p.box(-1, 3, 2 - l, 1, 4, 2 - l, Block.GlazedTerracotta)
  for (const x of [-2, 2]) p.cell(x, 1, 3 - l, Block.StonePlanter)
  if (form === 'Gestürzt') {
    p.box(1, 1, 4, 3, 1, 4, Block.Terracotta)
    p.cell(3, 1, 3, Block.RedClay)
  } else {
    p.box(1, 3, 2, 3, 3, 2, Block.Terracotta)
    p.cell(3, 2, 2, Block.RedClay)
  }

  p.cell(-2, 1, 2, Block.RedClay)
  if (form === 'Stehend') {
    p.box(2, 1, 2, 2, 3, 2, Block.Terracotta)
    p.cell(2, 4, 2, Block.GlazedTerracotta)
  } else if (form === 'Gestürzt') {
    p.box(2, 1, 2, 2, 1, 4, Block.Terracotta)
    p.cell(2, 1, 5, Block.GlazedTerracotta)
  } else {
    p.cell(2, 1, 2, Block.CutStone)
    p.box(2, 2, 2, 2, 3, 2, Block.Terracotta)
    p.cell(2, 4, 2, Block.MemorialFinial)
  }
  furnishCache(p, chestX, chestZ)
  p.describe('Räume', form === 'Sockel' ? 3 : 2)
})
