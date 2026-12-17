import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beaconLanding } from '../../../parts/beacon-landing'

export default definePrefab({
  lore: { stories: [
    'Im Mündungsfeuer verbrannte einst das letzte Ruder eines gestrandeten Boots. Sein Besitzer fand am Morgen drei neue am Strand. Niemand wollte das Geschenk zurücknehmen.',
  ] },
  id: 'beacon-7', name: 'Mündungsfeuer', family: 'beacon', residents: ['warden'], site: 'shallows',
  profile: { width: 3, length: 3, height: 7, groundProbeReach: 5, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 6,
}, p => {
  const height = p.appearance('Befeuerung', [3, 4, 5])
  beaconLanding(p, 3, -3, 3, Block.SlateAshlar)
  for (const x of [-1, 1]) for (const z of [-3, -1]) p.post(x, height, z, Block.BasaltBricks)
  p.box(-2, height, -3, 2, height, -1, Block.CopperPanel)
  p.cell(0, height + 1, -2, Block.Campfire)
  for (const side of [-2, 2]) p.cell(side, height + 1, -2, Block.SeaBeacon)
  p.box(-3, 1, -1, -3, 2, 1, Block.SplitFirewood)
  p.cell(-2, 1, 2, Block.Bench)
  p.treasure(1, 1, 1, [{ id: Item.Rod, count: 2 }, { id: Block.RopeCoil, count: 1 }])
})
