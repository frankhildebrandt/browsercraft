import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { warehouse } from '../../../parts/regional/warehouse'

export default defineRegionalSite({
  id: 'urban-warehouse', biome: 'urban', name: 'Güterhof am Stadtrand', site: 'field',
  lore: { stories: [
    'Als er unsere Straße rief, standen wir auf, alle zugleich. Da merkte ich erst, wie viele Nachbarn ich noch hatte.',
  ] },
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 10 },
  residents: ['merchant'], furnishing: Block.FreightCrate, roof: Block.TinPlate,
}, warehouse)
