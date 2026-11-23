import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'zedernhochland-lookout', biome: 'zedernhochland', name: 'Harzpfad-Warte', site: 'forest',
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5 },
  furnishing: Block.FreightCrate, roof: Block.CedarBoards,
}, lookout)
