import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'windklamm-refuge', biome: 'windklamm', name: 'Hochweidehaus über der Klamm', site: 'mountain',
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.DiningTable, roof: Block.TarredTimber,
}, refuge)
