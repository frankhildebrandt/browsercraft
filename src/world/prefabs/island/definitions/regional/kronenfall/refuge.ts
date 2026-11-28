import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'kronenfall-refuge', biome: 'kronenfall', name: 'Speicherhaus der alten Krone', site: 'shore',
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.SlateAshlar,
}, refuge)
