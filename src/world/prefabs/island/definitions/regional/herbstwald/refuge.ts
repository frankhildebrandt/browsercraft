import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'herbstwald-refuge', biome: 'herbstwald', name: 'Laubwindhaus', site: 'forest',
  lore: { stories: [
    'Sie hatte die Farbe im Kopf und fand kein Wort dafür. Der Färber wischte sich schon die Hände ab, als sein Lehrling noch einmal fragte.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.DiningTable, roof: Block.MapleBoards,
}, refuge('Walm', 'Laube'))
