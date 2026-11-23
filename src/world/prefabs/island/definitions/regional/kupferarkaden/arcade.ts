import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'kupferarkaden-arcade', biome: 'kupferarkaden', name: 'Marktpassage der Kupferschmiede', site: 'field',
  profile: { width: 6, length: 5, height: 5, groundProbeReach: 8 },
  furnishing: Block.FreightCrate, roof: Block.OxidizedCopper,
}, arcade)
