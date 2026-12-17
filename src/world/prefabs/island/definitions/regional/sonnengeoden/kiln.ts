import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'sonnengeoden-kiln', biome: 'sonnengeoden', name: 'Geodenschleiferei', site: 'field',
  lore: { stories: [
    'Im Buch des Schleifers ist die einzige unbezahlte Rechnung ein Tanz. Jedes Jahr kamen beide vorbei, um ihre Schuld zu verlängern.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  residents: ['miner'], furnishing: Block.QuartzLantern, roof: Block.SunstoneBrick,
}, kiln('Pult', 'Glaswand'))
