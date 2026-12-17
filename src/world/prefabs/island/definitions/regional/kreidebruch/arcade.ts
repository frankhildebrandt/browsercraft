import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'kreidebruch-arcade', biome: 'kreidebruch', name: 'Kreidehändler-Ladearkade', site: 'shore',
  lore: { stories: [
    'Der Riegel war immer mit der linken Hand gezeichnet. Wir hätten gleich wissen können, wer ihn malte.',
  ] },
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.IvoryTile,
}, arcade('Laderampe'))
