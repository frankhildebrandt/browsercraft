import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beaconLanding } from '../../../parts/beacon-landing'

export default definePrefab({
  lore: { stories: [
    'Die grüne Marke trieb nach dem Sturm vor ein anderes Riff. Eine Schülerin erkannte den falschen Schatten und warnte die Boote, ehe sie jemand wieder verankern konnte.',
  ] },
  id: 'beacon-8', name: 'Grüne Fahrwassermarke', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 2, length: 2, height: 9, groundProbeReach: 4, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 7,
}, p => {
  const h = p.appearance('Mastlänge', [5, 6, 8])
  beaconLanding(p, 2, -2, 2, Block.Driftwood)
  p.post(0, h, -1, p.palette.beam)
  for (let i = 0; i < 3; i++) p.box(i - 2, h - 2 + i, -1, 2 - i, h - 2 + i, -1, Block.GreenCeramic)
  p.cell(0, h + 1, -1, Block.SeaBeacon)
  p.cell(-2, 1, -1, Block.AnchorChain)
  p.cell(-1, 1, 1, Block.SurveyStone)
  p.treasure(1, 1, 1, [{ id: Item.Glass, count: 2 }, { id: Block.RopeCoil, count: 1 }])
})
