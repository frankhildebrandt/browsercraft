import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'sumpf-waterfront', biome: 'sumpf', name: 'Riedwacht', site: 'shallows',
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 8 },
  furnishing: Block.RopeCoil, roof: Block.WoodPaneling,
}, waterfront)
