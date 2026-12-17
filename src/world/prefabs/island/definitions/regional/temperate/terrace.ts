import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'temperate-terrace', biome: 'temperate', name: 'Birnweghof', site: 'field',
  lore: { stories: [
    'Der eine neue Baum trägt inzwischen süßere Äpfel. Trotzdem backen die drei Häuser den Kuchen noch nach demselben Rezept.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.HayBale, roof: Block.ClayRoofTile,
}, terrace('Giebel', 'Obstbaum'))
