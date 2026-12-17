import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'vulkan-kiln', biome: 'vulkan', name: 'Glutwarte mit Doppelkamin', site: 'mountain',
  lore: { stories: [
    'Der erste Schlag klang dumpf, der zweite klar. Beim dritten rief draußen schon jemand meinen Namen.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  residents: ['potter'], furnishing: Block.FreightCrate, roof: Block.BasaltBricks,
}, kiln('Flachdach', 'Windfang'))
