import { defineLandmark, portico } from '../../../parts/building/landmark'

export default defineLandmark({ id: 'urban-bibliothek', name: 'Stadtbibliothek', site: 'urban', family: 'town-civic',
  size: [7, 7], levels: 2, storey: 5, finish: 'brick', facades: ['Arkaden', 'Gesims'], roofs: ['Walmdach', 'Dachgarten'],
  interior: ['Lesesaal'] }, (p, { l, trim }) => portico(p, 5, l + 2, 4, trim))
