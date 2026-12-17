import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'schlamm-kiln', biome: 'schlamm', name: 'Zieglerei am Watt', site: 'field',
  lore: { stories: [
    'Die Brennstäbe waren frisch entrindet. Er behielt einen Splitter im Ärmel, den konnte er beim Erzählen herumzeigen.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  residents: ['potter'], furnishing: Block.ClayPlanter, roof: Block.Brick,
}, kiln('Walm', 'Windfang'))
