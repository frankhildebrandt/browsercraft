import { Block } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Kuppel', 'Randgrube', 'Lehmkammer'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Block.RedClay, count: 4 + Math.floor(p.roll(62, x, z) * 4) },
    { id: Block.CeramicJug, count: 1 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Der Lehrling setzte seine erste Schale zu dicht ans Feuer. Sie verformte sich zur Seite. Seine Mutter nahm sie mit und benutzte sie dreißig Jahre als Gießkanne.',
  ] },
  id: 'kiln-2', name: 'Lehmofen am Rand', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 1,
}, p => {
  const { w, l, form, chestX, chestZ } = walledYard(p, forms, 'Hof')
  const clay = Block.Terracotta
  p.box(1, 1, -5, 3, 2, -3, Block.RedClay)
  for (const z of [-5, -4, -3]) p.box(z === -4 ? 1 : 2, 3, z, z === -4 ? 3 : 2, 3, z, clay)
  p.cell(2, 4, -4, Block.CeramicJug)
  for (const x of [-w, -2]) {
    for (const z of [1 - l, -3]) p.box(x, 1, z, x, 4, z, p.palette.beam)
    p.box(x, 1, 2 - l, x, 1, -4, Block.RedClay)
  }
  p.box(-w, 5, -l, -2, 5, -2, Block.OchreTile)
  p.box(1 - w, 6, 1 - l, -2, 6, -3, Block.ClayRoofTile)
  for (let x = 1 - w; x <= -2; x++) p.cell(x, 1, 3, Block.CeramicJug)
  if (form === 'Randgrube') p.box(w - 1, 0, 2, w - 1, 0, l - 2, Block.RedClay)
  if (form === 'Lehmkammer') p.box(-w, 1, -l, -2, 4, -l, clay)

  p.cell(2, 1, -3, Block.Furnace)
  p.cell(-2, 1, 2, Block.RedClay)
  p.cell(1, 1, 2, Block.CeramicJug)
  if (form === 'Kuppel') p.cell(2, 2, -3, Block.Terracotta)
  if (form === 'Randgrube') p.cell(2, 0, 2, Block.Cinder)
  if (form === 'Lehmkammer') p.cell(2, 1, -2, Block.RedClay)
  furnishCache(p, chestX, chestZ)
  p.workspot('stock', 0, 1, [chestX, chestZ], 1)
  p.describe('Räume', form === 'Lehmkammer' ? 3 : 2)
})
