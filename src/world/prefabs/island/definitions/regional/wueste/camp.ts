import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'wueste-camp', biome: 'wueste', name: 'Schattenlager der Dünen', site: 'field',
  profile: { width: 4, length: 5, height: 3, groundProbeReach: 6 },
  furnishing: Block.CeramicJug,
}, camp)
