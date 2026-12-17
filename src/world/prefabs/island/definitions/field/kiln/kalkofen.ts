import { Block } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Schacht', 'Ring', 'Grube'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.Limestone, count: 3 + Math.floor(p.roll(62, x, z) * 4) },
    { id: Block.Chalk, count: 2 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Den frisch gebrannten Kalk trug man einst bis ans andere Ufer, um das Haus einer Witwe zu weißen. Als ihr Dach wieder leuchtete, diente es der Fähre als letzte Wegmarke.',
  ] },
  id: 'kiln-4', name: 'Kalkofen', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 3,
}, p => {
  const { w, form, chestX, chestZ } = walledYard(p, forms, 'Sockel')
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 1; z++) {
    const distance = Math.abs(x) + Math.abs(z)
    if (distance > 3) continue
    const y = distance <= 1 ? 6 : distance === 2 ? 4 : 2
    p.box(x + 1, 1, z - 4, x + 1, y, z - 4, Block.Limestone)
  }
  const top = form === 'Schacht' ? 10 : 7
  p.box(1, 5, -4, 1, top, -4, Block.Chalk)
  p.box(0, top, -4, 2, top, -4, Block.Limestone)
  p.cell(1, top, -4, Block.CopperGrille)
  p.box(1 - w, 1, 2, -2, 1, 4, Block.Limestone)
  if (form === 'Grube') p.box(2, 0, 2, 3, 0, 4, Block.Cinder)
  if (form === 'Ring') p.box(-1, 4, -5, 3, 4, -3, Block.Chalk)

  p.cell(2, 1, -3, Block.Furnace)
  p.cell(-2, 1, 2, Block.Limestone)
  p.cell(1, 1, 2, Block.Chalk)
  if (form === 'Schacht') p.cell(2, 2, -3, Block.Brick)
  if (form === 'Ring') p.cell(2, 1, -2, Block.Limestone)
  if (form === 'Grube') p.cell(2, 0, 2, Block.Cinder)
  furnishCache(p, chestX, chestZ)
  p.workspot('stock', 0, 1, [chestX, chestZ], 1)
  p.describe('Räume', form === 'Schacht' ? 3 : 2)
})
