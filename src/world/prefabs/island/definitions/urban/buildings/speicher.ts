import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Im Ladehof standen zwei Kisten ohne Zeichen. Der Speichermeister ließ sie vor Zeugen öffnen. In der einen lag Saatgut, in der anderen die verloren geglaubte Liste aller Empfänger.',
  ] },
  id: 'urban-speicher', residents: ['merchant'], name: 'Güterspeicher mit Ladehof', site: 'urban', family: 'town-industry',
  size: [8, 7], levels: 2, storey: 5, finish: 'brick', facades: ['Werkstatttore'], roofs: ['Sägezahn', 'Walmdach'],
  interior: ['Lager'] }, (p, { l, trim }) => {
  for (const x of [-5, 5]) {
    p.workspot('stock', x, l + 2, [x, l + 3])
    p.post(x, 0, l + 3, trim)
    p.box(x, 1, l + 3, x, 2, l + 3, Block.FreightCrate)
    p.box(x, 4, l, x, 4, l + 2, Block.IronCasement)
  }
})
