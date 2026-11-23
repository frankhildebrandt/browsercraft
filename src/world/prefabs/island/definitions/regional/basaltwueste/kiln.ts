import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'basaltwueste-kiln', biome: 'basaltwueste', name: 'Glaswerk der Basaltwüste', site: 'field',
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.BasaltBricks,
}, kiln)
