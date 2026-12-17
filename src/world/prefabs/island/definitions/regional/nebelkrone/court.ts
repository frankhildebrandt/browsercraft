import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'nebelkrone-court', biome: 'nebelkrone', name: 'Aufgebrochener Kreuzgang', site: 'field',
  lore: { stories: [
    'Das Papier im Kreuzgang war brüchig. Wir lernten die Nachricht auswendig, ehe jemand versuchte, sie herauszunehmen.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.MourningBell,
}, court('Bogen', 'Gewölbe'))
