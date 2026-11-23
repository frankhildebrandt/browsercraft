import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'ebenholzdschungel-court', biome: 'ebenholzdschungel', name: 'Lianenhof am Schwarzwasser', site: 'forest',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.StonePlanter,
}, court)
