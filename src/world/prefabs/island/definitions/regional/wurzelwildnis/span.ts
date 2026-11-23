import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { span } from '../../../parts/regional/span'

export default defineRegionalSite({
  id: 'wurzelwildnis-span', biome: 'wurzelwildnis', name: 'Wurzelwildnis-Kronendach', site: 'forest',
  profile: { width: 4, length: 8, height: 5, groundProbeReach: 10 },
  furnishing: Block.ClayPlanter, roof: Block.RedwoodBoards,
}, span)
