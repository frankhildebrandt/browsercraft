import { Block, Item } from '../../../../../block-ids'
import type { IslandPrefab } from '../../../island-prefab'
import { definePrefab } from '../../../prefab-design'
import { walledYard } from '../../../parts/walled-yard'

const forms = ['Schmelze', 'Kühlhaus', 'Ablass'] as const

function furnishCache(p: IslandPrefab, x: number, z: number) {
  const loot = [
    { id: p.palette.food.item, count: 2 + Math.floor(p.roll(61, x, z) * 3) },
    { id: Item.Glass, count: 2 + Math.floor(p.roll(62, x, z) * 4) },
    { id: Block.WhiteSand, count: 3 },
  ]
  p.treasure(x, 1, z, loot)
}

export default definePrefab({
  lore: { stories: [
    'Die Glasmacherin ließ eine Luftblase im Becher stehen. Im Gegenlicht sah ihr Kind darin den Ofen auf dem Kopf. Von da an bestellte das Dorf gerade diese Becher.',
  ] },
  id: 'kiln-3', name: 'Glashütte', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 5, length: 7, height: 6, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const { w, l, form, chestX, chestZ } = walledYard(p, forms, 'Fenster')
  for (const x of [-w, w]) {
    for (const z of [-l, -2, l - 2]) p.box(x, 3, z, x, 5, z, Block.GraphiteClinker)
    p.box(x, 5, -l, x, 5, l - 2, Block.CopperPanel)
  }
  for (let z = -l; z <= l - 2; z++) {
    const y = z % 2 ? 6 : 7
    if (y === 7) p.box(-w, 6, z, w, 6, z, Block.CopperPanel)
    p.box(-w, y, z, w, y, z, Block.ClearBasaltWindow + (p.rotation + 1) % 2)
  }
  p.box(1, 1, -5, 3, 3, -3, Block.GraphiteClinker)
  p.box(2, 4, -4, 2, form === 'Schmelze' ? 10 : 8, -4, Block.CopperPanel)
  p.box(-3, 1, -5, -2, 1, -3, Block.Bench)
  for (const x of [-3, -2]) p.cell(x, 2, -4, Block.WeatherGlass)

  p.cell(2, 1, -3, Block.Furnace)
  p.cell(-2, 1, 2, Block.WhiteSand)
  p.cell(1, 1, 2, Block.WeatherGlass)
  if (form === 'Schmelze') p.cell(2, 2, -3, Block.GlassworksFlue)
  if (form === 'Kühlhaus') {
    for (const x of [-3, 3]) p.box(x, 1, -2, x, 3, -2, Block.IronFence)
    p.box(-3, 4, -2, 3, 4, -2, Block.WeatherGlass)
  }
  if (form === 'Ablass') p.cell(2, 1, -2, Block.GlassworksFlue)
  furnishCache(p, chestX, chestZ)
  p.workspot('stock', 0, 1, [chestX, chestZ], 1)
  p.describe('Räume', form === 'Kühlhaus' ? 3 : 2)
})
