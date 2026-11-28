import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'nadelwald-refuge', biome: 'nadelwald', name: 'Harzhütte der Hochfichten', site: 'forest',
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.WoodPaneling,
}, refuge)
