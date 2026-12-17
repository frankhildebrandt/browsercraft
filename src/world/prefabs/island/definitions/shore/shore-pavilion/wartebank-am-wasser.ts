import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace } from '../../../parts/shore-terrace'

export default definePrefab({
  lore: { stories: [
    'Zwei Menschen warteten hier auf verschiedene Boote. Ihre Boote wurden längst abgewrackt, aber die beiden kamen bis ins hohe Alter immer wieder zur selben Stunde auf die Bank.',
  ] },
  id: 'shore-pavilion-2', name: 'Wartebank am Wasser', family: 'shore-pavilion', site: 'shore',
  profile: { width: 4, length: 2, height: 9, groundProbeReach: 6,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 1,
}, p => {
  shoreTerrace(p, 4, 2)
  const w = p.appearance('Sitzpaare', [1, 2, 3])
  for (const side of [-1, 1]) {
    p.box(side, 1, 0, w * side, 1, 0, Block.WoodenSeat)
    p.box(side, 1, -1, w * side, 1, -1, p.palette.wood)
    p.cell(4 * side, 1, 0, Block.ClayPlanter)
  }
  for (const x of [-4, 4]) p.box(x, 1, 2, Math.sign(x), 1, 2, Block.RidgeHandrail)
  p.treasure(3, 1, 1, [{ id: Block.WoodenSeat, count: 2 }, { id: Block.Driftwood, count: w }])
})
