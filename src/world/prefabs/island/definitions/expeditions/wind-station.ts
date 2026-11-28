import { Block } from '../../../../block-ids'
import { defineLandmark, roofBeacon } from '../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Die erste Messung misslang, weil das Gerät im Windschatten des Schreibers stand. Der Gehilfe vertauschte ihre Plätze. Seitdem steht sein Name unter der Windtafel.',
  ] },
  id: 'expedition-wind-station', name: 'Windmesser am Fels', site: 'mountain', family: 'expedition-wind-station',
  size: [4, 5], levels: 2, facades: ['Werkstatttore', 'Loggia'], roofs: ['Dachgarten'], interior: ['Lesesaal', 'Werkstatt'] },
(p, { storey, floors }) => {
  roofBeacon(p, [2, storey * floors + 1, 0], Block.StormCopper)
  p.post(1, 0, p.length + 2, Block.SunstoneBrick)
  p.cell(1, 1, p.length + 2, Block.ChartPlinth)
  p.cell(1, 2, p.length + 2, Block.CobaltVane)
})
