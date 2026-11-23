import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'basaltwueste-court', biome: 'basaltwueste', name: 'Schwarzer Säulenpass', site: 'mountain',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  furnishing: Block.MemorialFinial,
}, court)
