import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'mammutwald-refuge', biome: 'mammutwald', name: 'Wurzelhaus der Riesenbäume', site: 'forest',
  lore: { stories: [
    'An meinem Stand war der Ring eines Waldbrandes. Genau da legte ich immer das geräucherte Fleisch hin.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  residents: ['villager'], furnishing: Block.DiningTable, roof: Block.RedwoodBoards,
}, refuge('Doppelgiebel', 'Laube'))
