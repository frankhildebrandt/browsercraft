import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'nebelterrassen-refuge', biome: 'nebelterrassen', name: 'Regenherberge am Saum', site: 'mountain',
  lore: { stories: [
    'Sie aßen dieselbe Suppe und bestellten getrennte Löffel. Der Wirt besaß nur zwei aus Zinn, die klangen völlig verschieden.',
  ] },
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.Bookcase, roof: Block.GreenCeramic,
}, refuge('Walm', 'Lichtband'))
