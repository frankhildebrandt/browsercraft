import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'urban-kiln', biome: 'urban', name: 'Städtische Klinkerbrennerei', site: 'field',
  lore: { stories: [
    'Bei uns stand auf dem Papier nur noch Hinterhof. Selbst die Hausnummer war mit dem Putz von der Wand gefallen.',
  ] },
  profile: { width: 5, length: 5, height: 5, groundProbeReach: 7 },
  residents: ['potter'], furnishing: Block.FreightCrate, roof: Block.GraphiteClinker,
}, kiln('Doppelgiebel', 'Gerüst'))
