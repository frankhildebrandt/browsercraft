import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'kristallhochland-refuge', biome: 'kristallhochland', name: 'Quarzgrathaus', site: 'mountain',
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.QuartzLantern, roof: Block.SlateAshlar,
}, refuge)
