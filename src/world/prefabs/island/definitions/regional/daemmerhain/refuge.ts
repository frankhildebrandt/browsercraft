import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'daemmerhain-refuge', biome: 'daemmerhain', name: 'Waldhaus der Sporenkundler', site: 'forest',
  lore: { stories: [
    'Die Sporenkundlerin gab ihm bei der Abreise einen der Löffel mit. Ohne seinen Zwilling klingt er ganz gewöhnlich.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.VeilMushroom, roof: Block.EbonyBoards,
}, refuge('Tonne', 'Fensterbank'))
