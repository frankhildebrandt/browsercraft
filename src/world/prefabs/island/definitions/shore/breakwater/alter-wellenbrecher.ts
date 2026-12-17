import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { breakwater } from '../../../parts/breakwater'

export default definePrefab({
  lore: { stories: [
    'Beim Setzen des alten Wellenbrechers verschluckte die Flut täglich den letzten Stein. Erst die kleinste Maurerin passte unter den Überhang und fand die Lücke im Fundament.',
  ] },
  id: 'breakwater-4', name: 'Alter Wellenbrecher', family: 'breakwater', site: 'shore',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 7,
    maxGroundRelief: 12, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 3,
}, p => {
  const bend = p.appearance('Bogen', [2, 3, 4])
  const wall = breakwater(p, { span: 7, length: 2, stone: Block.TideLimestone, bend })
  if (!wall) return
  const { y, line } = wall
  for (const side of [-1, 1]) for (const x of [5, 6, 7]) {
    const z = line(x)
    p.post(side * x, y + x - 5, z + 1, Block.MossedAshlar)
    if (x === 7) p.cell(side * x, y + 3, z + 1, Block.CopperLantern)
  }
  p.treasure(-4, y + 1, line(-4) + 1, [{ id: Block.TideLimestone, count: 3 }, { id: Block.MooringBollard, count: 1 }])
})
