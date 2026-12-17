import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'sonnengeoden-court', biome: 'sonnengeoden', name: 'Hof der Sonnenlinsen', site: 'mountain',
  lore: { stories: [
    'Die eine wettete auf Honiggelb, der andere auf violette Streifen. Die Wette galt für einen Tanz.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  furnishing: Block.Sunlens,
}, court('Bogen', 'Spiegel'))
