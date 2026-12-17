import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'mediterran-arcade', biome: 'mediterran', name: 'Bernsteinloggia', site: 'field',
  lore: { stories: [
    'Der letzte Docht brannte nur an einer Ecke. Draußen sah das aus wie ein Boot, das seinen Kurs verlor.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.ClayPlanter, roof: Block.Terracotta,
}, arcade('Loggia'))
