import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'kristallhochland-court', biome: 'kristallhochland', name: 'Prismenhof am Kristallpfad', site: 'mountain',
  lore: { stories: [
    'Die Steine sprach der Meister sofort frei. Den Beutel behielt er als Beweisstück bis zum Mittagessen.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.Sunlens,
}, court('Stufentor', 'Spiegel'))
