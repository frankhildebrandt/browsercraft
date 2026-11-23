import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'windklamm-waterfront', biome: 'windklamm', name: 'Peerkai der Windklamm', site: 'shallows',
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 8, waterBody: 'ocean' },
  furnishing: Block.RopeCoil, roof: Block.TarredTimber,
}, waterfront)
