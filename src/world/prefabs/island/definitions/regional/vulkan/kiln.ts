import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'vulkan-kiln', biome: 'vulkan', name: 'Glutwarte mit Doppelkamin', site: 'mountain',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  residents: ['potter'], furnishing: Block.FreightCrate, roof: Block.BasaltBricks,
}, kiln)
