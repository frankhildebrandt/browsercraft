import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'birkenhain-refuge', biome: 'birkenhain', name: 'Birkenrindenküche', site: 'forest',
  lore: { stories: [
    'Was auf Rinde steht, kannst du nicht ausradieren. Darum hebt unsere Familie selbst die verschriebenen Streifen auf.',
  ] },
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.CeramicJug, roof: Block.WoodPaneling,
}, refuge('Pult', 'Backofen'))
