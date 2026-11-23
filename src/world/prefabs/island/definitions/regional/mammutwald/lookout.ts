import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'mammutwald-lookout', biome: 'mammutwald', name: 'Rotholzkrone mit Rundgang', site: 'forest',
  profile: { width: 4, length: 4, height: 8, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.RedwoodBoards,
}, lookout)
