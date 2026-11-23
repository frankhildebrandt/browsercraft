import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { tent } from '../../../parts/tent'

export default definePrefab({ id: 'landmark-zeltlager', name: 'Zeltlager am Wanderweg', site: 'field', family: 'camp-landmark', landmark: true,
  profile: { width: 11, length: 11, height: 5, groundProbeReach: 14 }, trimOffset: 3 }, p => {
  const camp = p.appearance('Lagerform', ['Drei Waldzelte', 'Vier Karawanenzelte'])
  const ochre = p.appearance('Plane', ['Helles Leinen', 'Ocker']) === 'Ocker'
  p.place(tent, [-7, 0, 0], { halfWidth: 2, halfLength: 3, ochre }, 3)
  p.place(tent, [7, 0, 0], { halfWidth: 2, halfLength: 3, ochre: !ochre }, 1)
  p.place(tent, [0, 0, -7], { halfWidth: 3, halfLength: 3, ochre })
  if (camp === 'Vier Karawanenzelte') p.place(tent, [0, 0, 7], { halfWidth: 2, halfLength: 3, ochre }, 2)
  p.foundation(2, 2, p.palette.stone)
  p.cell(0, 1, 0, Block.Campfire)
  for (const [x, z] of [[-2, -2], [2, 2]]) {
    p.cell(x, 1, z, Block.FreightCrate)
    p.cell(x, 2, z, Block.PaperLantern)
    p.cell(-x, 1, z, Block.HayBale)
  }
})
