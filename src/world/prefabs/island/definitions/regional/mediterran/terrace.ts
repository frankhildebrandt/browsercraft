import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'mediterran-terrace', biome: 'mediterran', name: 'Olivenhang mit Presshaus', site: 'shore',
  lore: { stories: [
    'Wir gaben unser Öl aus einer Suppenkelle dazu. Daher ist der Löffel über unserer Haustür größer als die anderen.',
  ] },
  profile: { width: 6, length: 6, height: 5, groundProbeReach: 8 },
  furnishing: Block.CeramicJug, roof: Block.ClayRoofTile,
}, terrace('Pult', 'Presse'))
