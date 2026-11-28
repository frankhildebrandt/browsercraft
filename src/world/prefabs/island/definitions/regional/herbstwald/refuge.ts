import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'herbstwald-refuge', biome: 'herbstwald', name: 'Laubwindhaus', site: 'forest',
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.DiningTable, roof: Block.MapleBoards,
}, refuge)
