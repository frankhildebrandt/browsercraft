import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'hafermark-refuge', biome: 'hafermark', name: 'Backhaus der Kornstraße', site: 'field',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  residents: ['villager'], furnishing: Block.DiningTable, roof: Block.ClayRoofTile,
}, refuge)
