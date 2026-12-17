import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'windklamm-refuge', biome: 'windklamm', name: 'Hochweidehaus über der Klamm', site: 'mountain',
  lore: { stories: [
    'Auf dem Grat konnte man die Stimme bis ins Tal verfolgen, doch von dort trug der Wind nichts herauf. Wir hielten das für ein schlechtes Omen.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.DiningTable, roof: Block.TarredTimber,
}, refuge('Pult', 'Laube'))
