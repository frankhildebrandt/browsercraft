import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'marmorkarst-court', biome: 'marmorkarst', name: 'Gratforum aus Travertin', site: 'mountain',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  furnishing: Block.ThronePlinth,
}, court)
