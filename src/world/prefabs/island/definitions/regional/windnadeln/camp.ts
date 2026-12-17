import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/camp'

export default defineRegionalSite({
  id: 'windnadeln-camp', biome: 'windnadeln', name: 'Leezelt am Steinpfad', site: 'field',
  lore: { stories: [
    'Das erste Mundstück war so dünn gefeilt, dass Licht hindurchschien. Spielen konnte darauf nicht einmal mehr der Meister.',
  ] },
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate,
}, camp('Seilmast'))
