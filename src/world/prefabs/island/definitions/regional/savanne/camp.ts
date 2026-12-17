import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/camp'

export default defineRegionalSite({
  id: 'savanne-camp', biome: 'savanne', name: 'Akazienlager am Wildpfad', site: 'field',
  lore: { stories: [
    'Zur Mittagszeit wird der Schatten der Uhr so kurz, dass man am besten zwei Leute nachsehen lässt. Einer bringt dem anderen Wasser.',
  ] },
  profile: { width: 5, length: 4, height: 4, groundProbeReach: 7 },
  furnishing: Block.HayBale,
}, camp('Akazie'))
