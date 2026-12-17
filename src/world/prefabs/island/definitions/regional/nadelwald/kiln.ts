import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'nadelwald-kiln', biome: 'nadelwald', name: 'Köhlerhaus an der Fichtenrinne', site: 'forest',
  lore: { stories: [
    'Es waren fünf Knöpfe. Vier saßen vorne und einer innen für den Tag, an dem einer verloren ging.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  residents: ['potter'], furnishing: Block.FreightCrate, roof: Block.SlateAshlar,
}, kiln('Giebel', 'Holzschuppen'))
