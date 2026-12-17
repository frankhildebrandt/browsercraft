import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'kupferarkaden-arcade', biome: 'kupferarkaden', name: 'Marktpassage der Kupferschmiede', site: 'field',
  lore: { stories: [
    'Mein Vater trug seinen Tauschnagel unterm Kragen. Davon blieb ihm jahrzehntelang ein grüner Fleck am Hals.',
  ] },
  profile: { width: 6, length: 5, height: 5, groundProbeReach: 8 },
  furnishing: Block.FreightCrate, roof: Block.OxidizedCopper,
}, arcade('Werkbänke'))
