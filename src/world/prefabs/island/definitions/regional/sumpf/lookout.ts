import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'sumpf-lookout', biome: 'sumpf', name: 'Weidenhorst', site: 'forest',
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5 },
  furnishing: Block.CeramicJug, roof: Block.WoodPaneling,
}, lookout)
