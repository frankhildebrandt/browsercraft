import { Block } from '../../../../block-ids'
import { defineLandmark } from '../../parts/building/landmark'

export default defineLandmark({ id: 'expedition-wayfarer-farm', name: 'Wegbauernhof', site: 'field', family: 'expedition-farm',
  size: [5, 5], levels: 1, facades: ['Gesims', 'Erker'], roofs: ['Satteldach', 'Walmdach'], interior: ['Lager', 'Gasthaus'] }, p => {
  const crop = p.appearance('Saat', ['Windkorn', 'Salzbohnen'])
  for (const side of [-1, 1]) for (let z = 3; z <= p.length + 2; z++) {
    p.post(side * 3, 0, z, Block.HeatherTurf)
    p.cell(side * 3, 1, z, crop === 'Windkorn' ? Block.WindgrainPatch : Block.SaltbeanBramble)
  }
  p.cell(-3, 1, p.length + 3, Block.HayBale)
})
