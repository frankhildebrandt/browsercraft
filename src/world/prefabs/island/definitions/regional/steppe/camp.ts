import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/camp'

export default defineRegionalSite({
  id: 'steppe-camp', biome: 'steppe', name: 'Viehweg am Ockerwall', site: 'field',
  lore: { stories: [
    'Das Gras bewegte sich gegen den Wind. Daran erkannte der alte Hirt, dass der rote Punkt kein Blatt war.',
  ] },
  profile: { width: 4, length: 4, height: 3, groundProbeReach: 6 },
  furnishing: Block.HayBale,
}, camp('Tränke'))
