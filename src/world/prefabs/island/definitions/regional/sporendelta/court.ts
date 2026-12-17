import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'sporendelta-court', biome: 'sporendelta', name: 'Violetter Sporenring', site: 'field',
  lore: { stories: [
    'Von nahem roch das Tuch nach feuchter Erde. Der Händler bestand sogar darauf, dass der Junge es draußen zusammenlegte.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  furnishing: Block.VeilMushroom,
}, court('Pfeiler', 'Beet'))
