import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { breakwater } from '../../../parts/breakwater'
import { timberBay } from '../../../parts/shore-terrace'
import { houseRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'Von der Terrasse sah der Wächter eine ungewöhnlich dunkle Welle. Es war ein Floß aus den Trümmern eines Hauses. Die Familie darauf hörte seine Glocke rechtzeitig.',
  ] },
  id: 'breakwater-7', name: 'Wachterrasse', family: 'breakwater', site: 'shore',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 7,
    maxGroundRelief: 12, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 6,
}, p => {
  const span = p.appearance('Terrassenbreite', [4, 5, 6])
  const wall = breakwater(p, { span, length: 4, stone: Block.GraniteAshlar })
  if (!wall) return
  const { y, end } = wall
  for (let x = -3; x <= 3; x++) for (let z = end - 3; z < end; z++) p.post(x, y, z, Block.SlateAshlar)
  p.place(timberBay, [0, y, end - 1], { w: 3, l: 2, height: 3 })
  p.place(houseRoof, [0, y + 4, end - 1], { halfWidth: 3, halfLength: 2, covering: 'patina', form: 'gable' })
  p.cell(-2, y + 1, end, Block.ChartPlinth)
  p.cell(-2, y + 1, end - 1, Block.WoodenSeat)
  p.box(-2, y + 1, end + 1, 2, y + 1, end + 1, Block.RidgeHandrail)
  p.treasure(2, y + 1, end, [{ id: Block.RescueReel, count: 1 }, { id: Block.RopeCoil, count: 2 }])
})
