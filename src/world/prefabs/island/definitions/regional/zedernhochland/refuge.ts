import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'zedernhochland-refuge', biome: 'zedernhochland', name: 'Zedernpasshaus', site: 'mountain',
  lore: { stories: [
    'Die Schreinerin schnitt dem Jungen dieselbe Kerbe in seinen Stock. Beim Wiedersehen hielten die Brüder Holz an Holz.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.Bookcase, roof: Block.BlueSlate,
}, refuge('Tonne', 'Laube'))
