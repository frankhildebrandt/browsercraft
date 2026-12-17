import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'schlamm-waterfront', biome: 'schlamm', name: 'Schlickwerft', site: 'shallows',
  lore: { stories: [
    'Den Umschlag bewahrte er unter einem Ziegel auf. Der Brief darin reiste danach noch viele Male trocken hin und her.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 7 },
  furnishing: Block.RopeCoil, roof: Block.RedClay,
}, waterfront('Tonne', 'Kran'))
