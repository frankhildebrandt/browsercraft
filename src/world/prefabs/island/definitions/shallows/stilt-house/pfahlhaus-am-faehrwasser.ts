import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { workingPier } from '../../../parts/working-pier'
import { fishingLodge } from '../../../parts/fishing-lodge'

export default definePrefab({
  lore: { stories: [
    'Der Fährmann hielt hier früher auch ohne Gäste. Eines Abends hob sich doch eine Hand am Fenster. Die alte Bewohnerin hatte zum ersten Mal seit Jahren Lust ans andere Ufer.',
  ] },
  id: 'stilt-house-3', name: 'Pfahlhaus am Fährwasser', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: { width: 5, length: 4, height: 8, groundProbeReach: 7, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 2,
}, p => {
  const worn = p.appearance('Erhaltung', ['Frisch geteert', 'Ausgebessert']) === 'Ausgebessert'
  workingPier(p, 5, 4, worn)
  const side = p.appearance('Fährseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  p.place(fishingLodge, [-side * 2, 0, -1], { covering: 'tile', wall: p.palette.wood })
  for (const z of [-3, 2]) {
    p.post(4 * side, 4, z, p.palette.beam)
    p.cell(5 * side, 1, z, Block.MooringBollard)
  }
  p.box(side * 4, 4, -3, side * 4, 4, 2, p.palette.wood)
  p.cell(side * 4, 3, 1, Block.ShipBell)
  p.box(side * 3, 1, -2, side * 3, 1, 0, Block.WoodenSeat)
  p.cell(side * 2, 1, -3, Block.RescueReel)
  p.treasure(side, 1, -3, [{ id: Block.RopeCoil, count: 3 }, { id: Block.Driftwood, count: 6 }])
})
