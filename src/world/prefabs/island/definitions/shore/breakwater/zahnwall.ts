import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { breakwater } from '../../../parts/breakwater'

export default definePrefab({
  lore: { stories: [
    'Man verspottete die ungleichen Zähne der Mauer. Nach dem Sturm blieben zwischen ihnen die Taue eines losgerissenen Boots hängen. Der Besitzer ging fortan selbst zum Ausbessern mit.',
  ] },
  id: 'breakwater-2', name: 'Zahnwall', family: 'breakwater', site: 'shore',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 7,
    maxGroundRelief: 12, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 1,
}, p => {
  const span = p.appearance('Zahnpaare', [2, 3, 4]) * 2
  const wall = breakwater(p, { span, length: 1, stone: Block.GraniteAshlar })
  if (!wall) return
  const { y, end } = wall
  for (let x = -span; x <= span; x += 2) {
    const h = Math.abs(x) === span ? 3 : x % 4 === 0 ? 2 : 1
    p.box(x, y + 1, end + 1, x, y + h, end + 1, Block.BasaltColumn)
  }
  p.cell(1, y + 1, end + 1, Block.RopeCoil)
  p.treasure(-span, y + 1, end, [{ id: Block.RopeCoil, count: 3 }, { id: Block.Driftwood, count: 2 }])
})
