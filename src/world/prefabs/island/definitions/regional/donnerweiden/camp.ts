import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/camp'

export default defineRegionalSite({
  id: 'donnerweiden-camp', biome: 'donnerweiden', name: 'Geschütztes Weidencamp', site: 'field',
  lore: { stories: [
    'Das Horn verlor die Kuh als Kalb. Im Regen hing ihr der halbe Strick übers Auge, und trotzdem sah sie mehr als wir.',
  ] },
  profile: { width: 4, length: 4, height: 3, groundProbeReach: 6 },
  furnishing: Block.HayBale,
}, camp('Pferch'))
