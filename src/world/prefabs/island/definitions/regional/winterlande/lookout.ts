import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'winterlande-lookout', biome: 'winterlande', name: 'Polarsternwacht', site: 'mountain',
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5, maxGroundRelief: 12 },
  furnishing: Block.FreightCrate, roof: Block.SnowyGranite,
}, lookout)
