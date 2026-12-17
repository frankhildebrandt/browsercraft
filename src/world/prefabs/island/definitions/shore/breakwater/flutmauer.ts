import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { breakwater } from '../../../parts/breakwater'

export default definePrefab({
  lore: { stories: [
    'An der Flutmauer malte ein Vater einen Strich für die Größe seiner Tochter. Nach der Sturmflut lag die Wasserlinie höher. Sie erinnerte ihn später beim Neubau an beide Maße.',
  ] },
  id: 'breakwater-5', name: 'Flutmauer', family: 'breakwater', site: 'shore',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 7,
    maxGroundRelief: 12, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 4,
}, p => {
  const h = p.appearance('Pegelmarken', [3, 4, 5])
  const wall = breakwater(p, { span: 6, length: 1, stone: Block.SlateAshlar })
  if (!wall) return
  const { y, end } = wall
  p.box(-6, y + 1, end + 1, 6, y + 2, end + 1, Block.FlemishBrick)
  p.box(-6, y + 3, end + 1, 6, y + 3, end + 1, Block.LimestoneAshlar)
  for (let i = 0; i <= h; i++) p.cell(-2, y + i, end, i % 2 ? Block.BlueCeramic : Block.IvoryTile)
  p.treasure(4, y + 1, end, [{ id: Block.SurveyStone, count: 1 }, { id: Block.BlueCeramic, count: h }])
})
