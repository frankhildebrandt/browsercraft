import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'winterlande-lookout', biome: 'winterlande', name: 'Polarsternwacht', site: 'mountain',
  lore: { stories: [
    'Unsere Wolle kratzte an den Fingern. Mitten im Sturm war ich froh um jede raue Faser, die ich durch den Handschuh spürte.',
  ] },
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5, maxGroundRelief: 12 },
  furnishing: Block.FreightCrate, roof: Block.SnowyGranite,
}, lookout('Stube', 'Fernrohr'))
