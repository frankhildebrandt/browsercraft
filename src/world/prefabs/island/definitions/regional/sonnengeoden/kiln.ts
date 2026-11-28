import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'sonnengeoden-kiln', biome: 'sonnengeoden', name: 'Geodenschleiferei', site: 'field',
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  residents: ['miner'], furnishing: Block.QuartzLantern, roof: Block.SunstoneBrick,
}, kiln)
