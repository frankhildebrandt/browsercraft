import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'aschelande-camp', biome: 'aschelande', name: 'Schutzlager an der Bimswand', site: 'field',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate,
}, camp)
