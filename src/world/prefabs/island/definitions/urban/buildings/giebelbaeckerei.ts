import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Beim Brand der Bäckerei trug der Lehrling den Sauerteig zum Nachbarn. Der erste Laib aus der neuen Backstube trug deshalb zwei Bäckerzeichen und wurde zwischen beiden Familien geteilt.',
  ] },
  id: 'urban-giebelbaeckerei', residents: ['baker'], name: 'Giebelbäckerei', site: 'urban', family: 'town-housing',
  size: [3, 4], levels: 2, finish: 'brick', facades: ['Glasfront', 'Gesims'], roofs: ['Satteldach'], interior: ['Gasthaus'] },
(p, { w, l }) => {
  p.cell(-w + 1, 1, -l + 1, Block.Furnace)
  const awning = Block.CedarRoof + (p.rotation + 2) % 4
  p.box(-w, 3, l + 1, w, 3, l + 1, awning)
})
