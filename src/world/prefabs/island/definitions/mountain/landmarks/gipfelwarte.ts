import { Block } from '../../../../../block-ids'
import { defineLandmark, roofBeacon } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'landmark-gipfelwarte', name: 'Gipfelwarte mit Dachterrasse', site: 'mountain', family: 'mountain-landmark',
  size: [6, 6], levels: 2, facades: ['Gesims', 'Arkaden'], roofs: ['Dachgarten'], interior: ['Lesesaal', 'Werkstatt'] },
(p, { storey, floors }) => {
  roofBeacon(p, [2, storey * floors + 1, -1], Block.BlueSlate)
  p.describe('Aufbau', 'Sternwarte')
})
