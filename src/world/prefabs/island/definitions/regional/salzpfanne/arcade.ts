import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'salzpfanne-arcade', biome: 'salzpfanne', name: 'Weißes Tor am Salzweg', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.SandstoneAshlar,
}, arcade)
