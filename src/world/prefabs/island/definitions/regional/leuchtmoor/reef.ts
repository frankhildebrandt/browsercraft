import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/reef'

export default defineRegionalSite({
  id: 'leuchtmoor-reef', biome: 'leuchtmoor', name: 'Versunkene Schilfhalle', site: 'reef',
  lore: { stories: [
    'Bei Hochwasser stößt manchmal Glas an die Pfähle. Er hielt dann mitten im Satz inne und lauschte.',
  ] },
  profile: { width: 3, length: 3, height: 4, groundProbeReach: 5 },
  furnishing: Block.Lanternweed,
}, reef('Schilfdach'))
