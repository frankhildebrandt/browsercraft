import { Block } from '../../../../../block-ids'
import { defineLandmark, roofBeacon } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'landmark-lotsenhaus', name: 'Lotsenhaus mit Signalwarte', site: 'shore', family: 'shore-landmark',
  size: [5, 5], levels: 3, facades: ['Gesims', 'Loggia'], roofs: ['Dachgarten'], interior: ['Wohnräume', 'Lager'] },
(p, { storey, floors }) => {
  const material = p.appearance('Signalsockel', ['Kupfer', 'Quarz']) === 'Kupfer' ? Block.OxidizedCopper : Block.QuartzPillar
  roofBeacon(p, [2, storey * floors + 1, -1], material)
})
