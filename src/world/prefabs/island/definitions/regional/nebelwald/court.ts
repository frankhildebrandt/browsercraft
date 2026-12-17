import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'nebelwald-court', biome: 'nebelwald', name: 'Nebelbecken mit Gedenkstein', site: 'forest',
  lore: { stories: [
    'Ich dachte, zum Familienruf müsse man geboren sein. Der Sammler meinte, hören könne jeder lernen.',
  ] },
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  furnishing: Block.GlowMoss,
}, court('Bogen', 'Wasserrinne'))
