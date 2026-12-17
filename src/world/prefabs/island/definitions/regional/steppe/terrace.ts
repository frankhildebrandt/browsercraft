import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'steppe-terrace', biome: 'steppe', name: 'Lehmhof der Grasmark', site: 'field',
  lore: { stories: [
    'Das Lamm trug den Flicken noch bis zur Schur. Man konnte es als einziges schon vom Stallfenster aus zählen.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.ClayPlanter, roof: Block.OchreTile,
}, terrace('Flachdach', 'Garben'))
