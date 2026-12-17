import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'nordwerk-refuge', biome: 'nordwerk', name: 'Nordwerk-Versorgungshaus', site: 'mountain',
  lore: { stories: [
    'Der Koch trank nach der Rettung zuerst selbst aus der Kanne. Dann bestand er darauf, dass die ganze Schicht sich setzte.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.BlueSlate,
}, refuge('Tonne', 'Ladebalken'))
