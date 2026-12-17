import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/camp'

export default defineRegionalSite({
  id: 'aschelande-camp', biome: 'aschelande', name: 'Schutzlager an der Bimswand', site: 'field',
  lore: { stories: [
    'Mara maß das Korn mit einem Fingerhut ab. Ich durfte ihn halten, und ich weiß noch, wie leicht die letzte Portion war.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate,
}, camp('Steinwand'))
