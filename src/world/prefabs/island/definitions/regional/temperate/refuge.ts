import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'temperate-refuge', biome: 'temperate', name: 'Heckenhütte', site: 'forest',
  profile: { width: 3, length: 3, height: 4, groundProbeReach: 5 },
  residents: ['villager'], furnishing: Block.Bookcase, roof: Block.WoodPaneling,
}, refuge)
