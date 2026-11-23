import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'kreidebruch-arcade', biome: 'kreidebruch', name: 'Kreidehändler-Ladearkade', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.IvoryTile,
}, arcade)
