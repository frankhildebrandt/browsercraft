import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'urban-kiln', biome: 'urban', name: 'Städtische Klinkerbrennerei', site: 'field',
  profile: { width: 5, length: 5, height: 5, groundProbeReach: 7 },
  residents: ['potter'], furnishing: Block.FreightCrate, roof: Block.GraphiteClinker,
}, kiln)
