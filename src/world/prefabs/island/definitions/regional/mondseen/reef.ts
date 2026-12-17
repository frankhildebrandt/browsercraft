import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/reef'

export default defineRegionalSite({
  id: 'mondseen-reef', biome: 'mondseen', name: 'Versunkener Hof des Mondspiegels', site: 'reef',
  lore: { stories: [
    'Neben der dunklen Stelle biss kein Fisch. Die Kinder sagten schon vorher, dort unten halte jemand eine Tür zu.',
  ] },
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6, waterBody: 'freshwater' },
  furnishing: Block.Lanternweed,
}, reef('Mondkranz'))
