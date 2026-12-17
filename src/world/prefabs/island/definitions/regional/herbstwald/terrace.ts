import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'herbstwald-terrace', biome: 'herbstwald', name: 'Ahornobstgarten', site: 'forest',
  lore: { stories: [
    'Man muss sich auf den Rücken legen. Das erste Kleid aus diesem Rot trug die Witwe zur Apfelernte.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.ClayPlanter, roof: Block.ClayRoofTile,
}, terrace('Walm', 'Obstbaum'))
