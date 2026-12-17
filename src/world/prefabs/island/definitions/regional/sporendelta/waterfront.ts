import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'sporendelta-waterfront', biome: 'sporendelta', name: 'Delta-Schöpfsteg', site: 'shallows',
  lore: { stories: [
    'Ich stand am Ufer und sah nur den violetten Fleck. Das Rufen ging im Wind unter, die Farbe blieb.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 7 },
  furnishing: Block.VeilMushroom, roof: Block.WoodPaneling,
}, waterfront('Pult', 'Schöpfwerk'))
