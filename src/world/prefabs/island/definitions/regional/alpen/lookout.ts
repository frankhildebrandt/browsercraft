import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'alpen-lookout', biome: 'alpen', name: 'Steinbockwarte', site: 'mountain',
  profile: { width: 3, length: 4, height: 7, groundProbeReach: 5, maxGroundRelief: 12 },
  furnishing: Block.StonePlanter, roof: Block.SnowyGranite,
}, lookout)
