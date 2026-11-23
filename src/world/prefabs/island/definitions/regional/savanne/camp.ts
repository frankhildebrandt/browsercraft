import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'savanne-camp', biome: 'savanne', name: 'Akazienlager am Wildpfad', site: 'field',
  profile: { width: 5, length: 4, height: 4, groundProbeReach: 7 },
  furnishing: Block.HayBale,
}, camp)
