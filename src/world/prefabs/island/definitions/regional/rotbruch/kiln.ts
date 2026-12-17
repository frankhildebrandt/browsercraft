import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'rotbruch-kiln', biome: 'rotbruch', name: 'Schlackenschmelze am Bruch', site: 'field',
  lore: { stories: [
    'Der Töpfer gab mir einmal Wasser aus dem ersten Krug. Am Boden blieb eine Spur Rot, feiner als gemahlener Zimt.',
  ] },
  profile: { width: 5, length: 4, height: 6, groundProbeReach: 7 },
  residents: ['miner'], furnishing: Block.FreightCrate, roof: Block.SlagBrick,
}, kiln('Flachdach', 'Gerüst'))
