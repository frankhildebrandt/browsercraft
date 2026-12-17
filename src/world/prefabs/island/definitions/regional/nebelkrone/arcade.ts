import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'nebelkrone-arcade', biome: 'nebelkrone', name: 'Wachtgang der Totenlaternen', site: 'field',
  lore: { stories: [
    'Die Frau kannte die fehlende Zeile am Atem. Sie hatte beim Aufsagen immer an derselben Stelle Luft geholt.',
  ] },
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  furnishing: Block.Witchglass, roof: Block.CryptMasonry,
}, arcade('Lichtergang'))
