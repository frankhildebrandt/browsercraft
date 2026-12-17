import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { breakwater } from '../../../parts/breakwater'

export default definePrefab({
  lore: { stories: [
    'Nach dem Einsturz fanden die Maurer in der Mauer einen hohlen Krug. Darin lag der Lohnzettel ihres Großvaters. Sie legten beim Wiederaufbau ihren eigenen dazu.',
  ] },
  id: 'breakwater-6', name: 'Verstürzte Gezeitenmauer', family: 'breakwater', site: 'shore',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 7,
    maxGroundRelief: 12, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 5,
}, p => {
  const gap = p.appearance('Bresche', [-4, -3, 3, 4])
  const wall = breakwater(p, { span: 7, length: 1, stone: Block.MossedAshlar, breach: gap })
  if (!wall) return
  const { y, end } = wall
  for (const x of [-7, -6, -2, 2, 6, 7]) {
    if (Math.abs(gap - x) <= 1) continue
    p.post(x, y + (Math.abs(x) === 7 ? 3 : 1), end + 1, Block.GraniteAshlar)
  }
  p.post(gap, y - 1, end + 3, Block.MossCobble)
  p.cell(-gap, y + 1, end + 1, Block.CeramicJug)
  p.treasure(-gap, y + 1, end, [{ id: Block.CeramicJug, count: 1 }, { id: Block.SilverRelief, count: 1 }])
})
