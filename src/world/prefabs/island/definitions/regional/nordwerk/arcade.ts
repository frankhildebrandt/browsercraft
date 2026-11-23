import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'nordwerk-arcade', biome: 'nordwerk', name: 'Polarkai mit Vorratsstollen', site: 'shore',
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.StormCopper,
}, arcade)
