import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'regenwald-lookout', biome: 'regenwald', name: 'Kronenwarte am Farnhang', site: 'forest',
  lore: { stories: [
    'Die Lehrtochter legte den Farn in eine Astgabel. Wenn der Wind dreht, tröpfelt er heute noch daneben.',
  ] },
  profile: { width: 4, length: 4, height: 7, groundProbeReach: 6 },
  furnishing: Block.ClayPlanter, roof: Block.BambooSlats,
}, lookout('Stube', 'Baldachin'))
