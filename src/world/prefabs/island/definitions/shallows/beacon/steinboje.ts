import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beaconLanding } from '../../../parts/beacon-landing'

export default definePrefab({
  lore: { stories: [
    'Die Steinboje hielt man nach der Flut für verrückt. Doch die Vermesserin fand ihren alten Anker unberührt. Der Strand hatte sich verschoben, und die Karten mussten neu gezeichnet werden.',
  ] },
  id: 'beacon-1', name: 'Steinboje', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 2, length: 2, height: 6, groundProbeReach: 4, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 0,
}, p => {
  const h = p.appearance('Steinlagen', [2, 3, 4])
  const base = p.appearance('Sockel', ['Kalk', 'Granit']) === 'Kalk' ? Block.TideLimestone : Block.GraniteAshlar
  beaconLanding(p, 2, -2, 2, base)
  for (const x of [-1, 0, 1]) p.post(x, 1, -1, base)
  p.box(0, 2, -1, 0, h, -1, Block.SurveyStone)
  p.cell(0, h + 1, -1, Block.SeaBeacon)
  p.cell(0, h + 2, -1, Block.BrassPanel)
  p.cell(-1, 1, 1, Block.ChartPlinth)
  p.treasure(1, 1, 1, [{ id: Item.BrinePearl, count: 2 }, { id: Block.RopeCoil, count: 1 }])
})
