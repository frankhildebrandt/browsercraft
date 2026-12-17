import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'kronenfall-arcade', biome: 'kronenfall', name: 'Verfallener Wachhof', site: 'field',
  lore: { stories: [
    'Keiner gab den Wachen den Koch preis. Wir hatten alle gesehen, wie der Mehlsack sich hob und wieder senkte.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.WardLantern, roof: Block.CrownAshlar,
}, arcade('Wachstube'))
