import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'koenigsgipfel-refuge', biome: 'koenigsgipfel', name: 'Schartenhaus am Königspfad', site: 'mountain',
  lore: { stories: [
    'Der Hirt wollte keinen Preis. Er bat um ein Büschel frisches Gras, denn seine Gefährtin hatte unterwegs den Proviant gefressen.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.BlueSlate,
}, refuge('Giebel', 'Stufengiebel'))
