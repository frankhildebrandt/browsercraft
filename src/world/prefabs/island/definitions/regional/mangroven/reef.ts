import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/reef'

export default defineRegionalSite({
  id: 'mangroven-reef', biome: 'mangroven', name: 'Versunkene Gezeitenschwelle', site: 'reef',
  lore: { stories: [
    'Meine Großmutter war die Greta vom Namen. Sie ärgerte sich, weil es eigentlich ihr anderes Knie war, das so einen Knick hatte.',
  ] },
  profile: { width: 3, length: 3, height: 4, groundProbeReach: 5, waterBody: 'ocean' },
  furnishing: Block.Eelgrass,
}, reef('Schwelle'))
