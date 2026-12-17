import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/reef'

export default defineRegionalSite({
  id: 'perlenlagune-reef', biome: 'perlenlagune', name: 'Versunkener Hof der Perlfischer', site: 'reef',
  lore: { stories: [
    'Über die schiefe Perle wurde am Kai viel gelacht. Ada sagte immer, eine runde könnte man verlieren, ohne zu wissen, welche fehlt.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6, waterBody: 'ocean' },
  furnishing: Block.Starwort,
}, reef('Muschelbank'))
