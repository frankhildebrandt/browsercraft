import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'rotbruch-court', biome: 'rotbruch', name: 'Schwarze Signalstätte', site: 'mountain',
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.SulfurGlass,
}, court)
