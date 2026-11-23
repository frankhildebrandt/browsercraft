import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'kupfercanyon-kiln', biome: 'kupfercanyon', name: 'Verlassene Kupferschmelze', site: 'field',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.FreightCrate, roof: Block.CopperPanel,
}, kiln)
