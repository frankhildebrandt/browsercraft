import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'regenwald-court', biome: 'regenwald', name: 'Überwucherter Farnschrein', site: 'forest',
  lore: { stories: [
    'Wir stellten eine zweite Schale direkt daneben. Die blieb trocken. Erst da hörte der Meister auf, über faule Lehrlinge zu schimpfen.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  furnishing: Block.StonePlanter,
}, court('Bogen', 'Beet'))
