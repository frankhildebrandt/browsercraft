import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'kristallhochland-refuge', biome: 'kristallhochland', name: 'Quarzgrathaus', site: 'mountain',
  lore: { stories: [
    'Die Schwester nähte den Knopf später an seine Weste. Von da an klirrte er nur, wenn der Junge tanzte.',
  ] },
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.QuartzLantern, roof: Block.SlateAshlar,
}, refuge('Giebel', 'Lichtband'))
