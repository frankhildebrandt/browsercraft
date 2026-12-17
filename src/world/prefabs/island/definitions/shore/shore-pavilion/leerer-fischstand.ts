import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace, timberBay } from '../../../parts/shore-terrace'
import { counter, houseRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'Als der Fischer erkrankte, legten die Kunden Münzen auf seinen leeren Stand. Der erste Fang nach der Genesung ging in kleinen Päckchen an ihre Türen.',
  ] },
  id: 'shore-pavilion-6', name: 'Leerer Fischstand', family: 'shore-pavilion', site: 'shore',
  profile: { width: 4, length: 3, height: 9, groundProbeReach: 6,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 5,
}, p => {
  shoreTerrace(p, 4, 3)
  const side = p.appearance('Auslage', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  p.place(timberBay, [side * 2, 0, 0], { w: 1, l: 2, height: 3 })
  p.place(houseRoof, [side * 2, 4, 0], { halfWidth: 1, halfLength: 2, form: 'shed', covering: 'canvas' })
  p.place(counter, [side, 1, -1], { length: 3, finish: 'market', object: 'scale' }, 1)
  p.cell(-2 * side, 1, 1, Block.FreightCrate)
  p.cell(-2 * side, 2, 1, Block.RopeCoil)
  p.treasure(3 * side, 1, -1, [{ id: Block.DryingNet, count: 1 }, { id: Block.RopeCoil, count: 3 }])
})
