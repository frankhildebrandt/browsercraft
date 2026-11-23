import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'gipsduenen-court', biome: 'gipsduenen', name: 'Gipshof der Wanderdünen', site: 'field',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  furnishing: Block.MemorialFinial,
}, court)
