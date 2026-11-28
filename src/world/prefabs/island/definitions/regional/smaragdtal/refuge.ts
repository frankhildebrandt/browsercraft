import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'smaragdtal-refuge', biome: 'smaragdtal', name: 'Talhaus der Steinsucher', site: 'forest',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.SlateAshlar,
}, refuge)
