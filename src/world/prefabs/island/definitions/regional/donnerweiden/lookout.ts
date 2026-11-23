import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'donnerweiden-lookout', biome: 'donnerweiden', name: 'Sturmwarte der Donnerweiden', site: 'field',
  profile: { width: 4, length: 3, height: 7, groundProbeReach: 6 },
  furnishing: Block.CobaltVane, roof: Block.StormCopper,
}, lookout)
