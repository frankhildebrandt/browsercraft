import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'grauweite-court', biome: 'grauweite', name: 'Schalenhof der Grauweite', site: 'field',
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  furnishing: Block.FossilRib,
}, court)
