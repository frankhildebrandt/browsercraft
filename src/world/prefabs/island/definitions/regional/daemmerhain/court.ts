import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'daemmerhain-court', biome: 'daemmerhain', name: 'Dämmerhof der Nachtblüten', site: 'forest',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.Moonbell,
}, court)
