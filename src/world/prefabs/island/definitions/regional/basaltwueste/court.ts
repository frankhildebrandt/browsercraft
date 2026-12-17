import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'basaltwueste-court', biome: 'basaltwueste', name: 'Schwarzer Säulenpass', site: 'mountain',
  lore: { stories: [
    'Wer den Stein aufhob, hatte den Ruß hinterher auf der Schulter. Daran erkannten wir, wer schon getragen hatte.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  furnishing: Block.MemorialFinial,
}, court('Pfeiler', 'Allee'))
