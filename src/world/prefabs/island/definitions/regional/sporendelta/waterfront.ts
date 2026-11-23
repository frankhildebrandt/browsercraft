import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'sporendelta-waterfront', biome: 'sporendelta', name: 'Delta-Schöpfsteg', site: 'shallows',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 7 },
  furnishing: Block.VeilMushroom, roof: Block.WoodPaneling,
}, waterfront)
