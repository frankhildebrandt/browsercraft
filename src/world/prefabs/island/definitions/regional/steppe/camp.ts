import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'steppe-camp', biome: 'steppe', name: 'Viehweg am Ockerwall', site: 'field',
  profile: { width: 4, length: 4, height: 3, groundProbeReach: 6 },
  furnishing: Block.HayBale,
}, camp)
