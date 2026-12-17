import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'klippen-arcade', biome: 'klippen', name: 'Kreidepass mit Felsbogen', site: 'mountain',
  lore: { stories: [
    'Bei Ebbe gingen wir Kinder nachlesen. Die letzte Zeile war so klein, dass nur meine Schwester sie entziffern konnte.',
  ] },
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.StonePlanter, roof: Block.Shale,
}, arcade('Felsdurchlass'))
