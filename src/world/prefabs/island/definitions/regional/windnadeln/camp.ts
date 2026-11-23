import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'windnadeln-camp', biome: 'windnadeln', name: 'Leezelt am Steinpfad', site: 'field',
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate,
}, camp)
