import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'savanne-arcade', biome: 'savanne', name: 'Tränkepassage am Rotufer', site: 'shore',
  lore: { stories: [
    'Die Hirten hatten ihre Stäbchen am Ende verschieden rund geschnitzt. Der Jüngste konnte die Lose schon am Griff unterscheiden.',
  ] },
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  furnishing: Block.CeramicJug, roof: Block.Terracotta,
}, arcade('Tränke'))
