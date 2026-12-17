import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'sumpf-lookout', biome: 'sumpf', name: 'Weidenhorst', site: 'forest',
  lore: { stories: [
    'Das Kind hatte den Klöppel so fest gehalten, dass die Form noch abends in seiner Hand stand.',
  ] },
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5 },
  furnishing: Block.CeramicJug, roof: Block.WoodPaneling,
}, lookout('Streben', 'Walm'))
