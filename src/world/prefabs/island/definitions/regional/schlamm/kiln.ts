import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'schlamm-kiln', biome: 'schlamm', name: 'Zieglerei am Watt', site: 'field',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  residents: ['potter'], furnishing: Block.ClayPlanter, roof: Block.Brick,
}, kiln)
