import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Der Gärtnerin erfror ihr schönster Orangenbaum. Unter der Veredelung schlug er bitter wieder aus. Aus seinen Früchten kochte sie jene Marmelade, für die später selbst der Rat anstand.',
  ] },
  id: 'urban-orangerie', residents: ['gardener'], name: 'Städtische Orangerie', site: 'urban', family: 'town-garden',
  size: [7, 8], levels: 1, storey: 5, finish: 'brick', facades: ['Glasfront'], roofs: ['Glasdach'],
  interior: ['Pflanzenhaus'] }, (p, { w, l }) => {
  for (const x of [-w + 1, w - 1]) {
    p.workspot('water', x, l + 3, [x, l + 2])
    p.post(x, 0, l + 2, Block.LimestoneAshlar)
    p.cell(x, 1, l + 2, Block.ClayPlanter)
    p.cell(x, 2, l + 2, Block.Moonbell)
  }
})
