import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'nadelwald-kiln', biome: 'nadelwald', name: 'Köhlerhaus an der Fichtenrinne', site: 'forest',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  residents: ['potter'], furnishing: Block.FreightCrate, roof: Block.SlateAshlar,
}, kiln)
