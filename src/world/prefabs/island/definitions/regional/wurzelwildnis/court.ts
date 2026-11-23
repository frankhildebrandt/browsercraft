import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'wurzelwildnis-court', biome: 'wurzelwildnis', name: 'Alter Wurzelwall mit Tor', site: 'forest',
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.RootTotem,
}, court)
