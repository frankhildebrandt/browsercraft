import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'windnadeln-lookout', biome: 'windnadeln', name: 'Windnadel-Observatorium', site: 'mountain',
  lore: { stories: [
    'Am Ende der Melodie hielten beide ganz still. Da hörten auch wir, welche Stimme der Wind übernommen hatte.',
  ] },
  profile: { width: 4, length: 3, height: 7, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.Sunlens, roof: Block.SandstoneAshlar,
}, lookout('Streben', 'Fernrohr'))
