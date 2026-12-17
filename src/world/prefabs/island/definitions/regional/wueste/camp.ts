import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/camp'

export default defineRegionalSite({
  id: 'wueste-camp', biome: 'wueste', name: 'Schattenlager der Dünen', site: 'field',
  lore: { stories: [
    'Wer im Schatten liegt und nach oben sieht, kann die Wegzeichen zählen. Selbst wer nie lesen gelernt hat, findet so den Brunnen.',
  ] },
  profile: { width: 4, length: 5, height: 3, groundProbeReach: 6 },
  furnishing: Block.CeramicJug,
}, camp('Sonnensegel'))
