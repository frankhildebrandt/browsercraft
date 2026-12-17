import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { workingPier, dryingRack, pierCanopy } from '../../../parts/working-pier'

export default definePrefab({
  lore: { stories: [
    'Der erste Kescher dieser Hütte war aus einer alten Gardine gemacht. Er riss beim größten Fang. Der Fisch entkam, doch die viel feineren Maschen retteten die übrige Brut.',
  ] },
  id: 'stilt-house-1', name: 'Kescherhütte', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: { width: 3, length: 4, height: 8, groundProbeReach: 7, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 0,
}, p => {
  const worn = p.appearance('Erhaltung', ['Frisch geteert', 'Ausgebessert']) === 'Ausgebessert'
  workingPier(p, 3, 4, worn)
  const side = p.appearance('Keschergestell', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  p.place(pierCanopy, [0, 1, -2], { halfWidth: 2, halfLength: 2, wall: -side, steep: true })
  p.place(dryingRack, [3 * side, 1, 1], { span: 2, weathered: worn }, 1)
  p.cell(0, 1, -3, Block.Bench)
  p.cell(1, 1, -3, Block.RopeCoil)
  p.bed(-side, 1, -2, 0)
  p.treasure(side, 1, -1, [{ id: Block.DryingNet, count: 2 }, { id: Block.RopeCoil, count: 1 }])
})
