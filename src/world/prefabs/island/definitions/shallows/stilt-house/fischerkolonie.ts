import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { workingPier, dryingRack } from '../../../parts/working-pier'
import { fishingLodge } from '../../../parts/fishing-lodge'

export default definePrefab({
  lore: { stories: [
    'In der Kolonie teilte man die Fänge nach Pfählen auf. Als ein Haus einstürzte, blieb sein Anteil am Nachbarpfahl hängen, bis die Familie ihr Dach wiederhatte.',
  ] },
  id: 'stilt-house-8', residents: ['fisher', 'fisher'], name: 'Fischerkolonie', family: 'stilt-house', site: 'shallows',
  profile: { width: 7, length: 5, height: 8, groundProbeReach: 8, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 7,
}, p => {
  const worn = p.appearance('Erhaltung', ['Frisch geteert', 'Ausgebessert']) === 'Ausgebessert'
  workingPier(p, 7, 5, worn)
  const stagger = p.appearance('Häuserzeile', ['Versetzt', 'Paarweise']) === 'Versetzt'
  for (const x of [-4, 4]) {
    const z = x > 0 && stagger ? 0 : -2
    for (const lane of [x - 2, x + 2]) for (const end of [z - 2, z + 2]) p.post(lane, 0, end, p.palette.beam)
    p.place(fishingLodge, [x, 0, z], { covering: x < 0 ? 'thatch' : 'cedar', wall: x < 0 ? p.palette.wood : Block.Driftwood })
  }
  p.place(dryingRack, [0, 1, -3], { span: 1, weathered: worn })
  p.cell(-2, 1, 2, Block.Bench)
  p.workspot('hammer', -3, 2, [-2, 2], 1)
  p.cell(-6, 1, 3, Block.RopeCoil)
  p.treasure(2, 1, 3, [{ id: Block.DryingNet, count: 3 }, { id: Block.Driftwood, count: 8 }])
})
