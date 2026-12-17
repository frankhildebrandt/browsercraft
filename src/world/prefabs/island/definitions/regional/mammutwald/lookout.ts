import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'mammutwald-lookout', biome: 'mammutwald', name: 'Rotholzkrone mit Rundgang', site: 'forest',
  lore: { stories: [
    'Den ersten Tropfen fing sie mit der Waagschale auf. Bis sie unten ankam, hätte sie das Wasser fast verkaufen können.',
  ] },
  profile: { width: 4, length: 4, height: 8, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.RedwoodBoards,
}, lookout('Streben', 'Baldachin'))
