import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'wueste-arcade', biome: 'wueste', name: 'Karawanentor am Sandmeer', site: 'field',
  profile: { width: 6, length: 4, height: 5, groundProbeReach: 8 },
  furnishing: Block.CeramicJug, roof: Block.SandstoneAshlar,
}, arcade)
