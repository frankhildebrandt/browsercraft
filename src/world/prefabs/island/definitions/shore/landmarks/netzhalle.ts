import { Block } from '../../../../../block-ids'
import { defineLandmark } from '../../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Der Netzmeister bestand auf einem hellen Faden im dunklen Tau. Als sein Sohn über Bord ging, konnte die Mannschaft genau diesem Faden unter Wasser folgen.',
  ] },
  id: 'landmark-netzhalle', name: 'Netzhalle mit Packhof', site: 'shore', family: 'shore-landmark',
  size: [7, 6], levels: 1, storey: 5, finish: 'wood', facades: ['Werkstatttore'], roofs: ['Sägezahn', 'Satteldach'],
  interior: ['Lager'] }, (p, { w, l }) => {
  for (const x of [-w + 1, w - 1]) {
    p.post(x, 3, l + 3, p.palette.beam)
    p.box(x, 3, l, x, 3, l + 3, Block.CopperGrille)
    p.post(x, 0, l + 1, p.palette.wood)
    p.cell(x, 1, l + 1, Block.RopeCoil)
  }
})
