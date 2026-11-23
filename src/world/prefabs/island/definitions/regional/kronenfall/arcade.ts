import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'kronenfall-arcade', biome: 'kronenfall', name: 'Verfallener Wachhof', site: 'field',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.WardLantern, roof: Block.CrownAshlar,
}, arcade)
