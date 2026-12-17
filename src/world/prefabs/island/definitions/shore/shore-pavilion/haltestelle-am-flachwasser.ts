import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace, timberBay } from '../../../parts/shore-terrace'
import { houseRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'Die Haltestelle hatte lange keine Tafel. Die Fährfrau legte für jede verbleibende Fahrt einen Stein auf die Bank. Wer den letzten sah, wusste, dass er heute mitmusste.',
  ] },
  id: 'shore-pavilion-4', name: 'Haltestelle am Flachwasser', family: 'shore-pavilion', site: 'shore',
  profile: { width: 4, length: 3, height: 9, groundProbeReach: 6,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 3,
}, p => {
  shoreTerrace(p, 4, 3)
  const trips = p.appearance('Verbleibende Fahrten', [1, 2, 3])
  p.place(timberBay, [0, 0, -1], { w: 3, l: 1, height: 3 })
  p.place(houseRoof, [0, 4, -1], { halfWidth: 3, halfLength: 1, form: 'gable', covering: 'cedar' })
  p.box(-3, 1, -1, -1, 1, -1, Block.WoodenSeat)
  p.box(1, 1, -1, 3, 1, -1, Block.DiningTable)
  p.box(1, 2, -1, trips, 2, -1, Block.SurveyStone)
  p.post(-2, 4, 3, p.palette.beam)
  p.cell(-1, 4, 3, p.palette.beam)
  p.cell(-1, 3, 3, Block.ShipBell)
  p.cell(2, 1, 3, Block.MooringBollard)
  p.treasure(3, 1, 1, [{ id: Block.RopeCoil, count: trips }, { id: Block.SurveyStone, count: 1 }])
})
