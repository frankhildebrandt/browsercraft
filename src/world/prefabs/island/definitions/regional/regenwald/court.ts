import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'regenwald-court', biome: 'regenwald', name: 'Überwucherter Farnschrein', site: 'forest',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  furnishing: Block.StonePlanter,
}, court)
