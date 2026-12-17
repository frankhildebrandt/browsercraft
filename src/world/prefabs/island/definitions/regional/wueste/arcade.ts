import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'wueste-arcade', biome: 'wueste', name: 'Karawanentor am Sandmeer', site: 'field',
  lore: { stories: [
    'Die Tante hatte uns verboten, den Krug auszuspülen. Wir hielten sie für geizig mit dem Wasser. Das war sie auch, aber sie hatte noch einen Grund.',
  ] },
  profile: { width: 6, length: 4, height: 5, groundProbeReach: 8 },
  furnishing: Block.CeramicJug, roof: Block.SandstoneAshlar,
}, arcade('Zeltdach'))
