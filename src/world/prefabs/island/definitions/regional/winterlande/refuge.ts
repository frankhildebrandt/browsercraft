import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'winterlande-refuge', biome: 'winterlande', name: 'Tauwetterhütte', site: 'field',
  lore: { stories: [
    'Am Saum der Mütze hängen drei verschieden blaue Fäden. Jeder ist der letzte Rest vom Weg einer anderen Familie.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.Bookcase, roof: Block.BlueSlate,
}, refuge('Tonne', 'Backofen'))
