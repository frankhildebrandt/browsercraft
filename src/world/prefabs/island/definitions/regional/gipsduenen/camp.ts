import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'gipsduenen-camp', biome: 'gipsduenen', name: 'Weiße Leinwandstation', site: 'field',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.CeramicJug,
}, camp)
