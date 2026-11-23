import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'mondseen-waterfront', biome: 'mondseen', name: 'Mondsee-Lesesteg', site: 'shore',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 7, waterBody: 'freshwater' },
  furnishing: Block.Bookcase, roof: Block.SlateMosaic,
}, waterfront)
