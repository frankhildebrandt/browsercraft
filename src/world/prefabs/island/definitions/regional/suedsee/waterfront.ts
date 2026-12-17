import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'suedsee-waterfront', biome: 'suedsee', name: 'Korallenpier mit Sonnenhalle', site: 'shallows',
  lore: { stories: [
    'Ihr Vater stellte sich hinter sie und hielt beide Hände offen. So sah die ganze Mannschaft, wer das Boot steuerte.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8 },
  furnishing: Block.CeramicJug, roof: Block.BambooSlats,
}, waterfront('Flachdach', 'Lichtpfad'))
