import { Block } from '../../../../block-ids'
import { defineLandmark } from '../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Im Bootsschuppen lag ein Rumpf, den niemand bezahlen konnte. Die Witwen der Werft arbeiteten die letzte Planke gemeinsam ein. Er wurde das erste Rettungsboot, das allen gehörte.',
  ] },
  id: 'expedition-storm-boatworks', residents: ['fisher', 'builder'], name: 'Sturmwerft mit Bootsschuppen', site: 'shore', family: 'expedition-boatworks',
  size: [6, 6], levels: 1, facades: ['Werkstatttore', 'Arkaden'], roofs: ['Sägezahn', 'Satteldach'], interior: ['Werkstatt', 'Lager'] }, p => {
  for (const x of [-1, 1]) p.workspot('hammer', x, p.length - 1, [2 * x, p.length + 3], 1)
  for (const side of [-1, 1]) {
    p.post(side * 2, 0, p.length + 3, Block.StormCopper)
    p.box(side * 2, 1, p.length + 3, side * 2, 2, p.length + 3, Block.StormCopper)
    p.cell(side * 2, 3, p.length + 3, side < 0 ? Block.CobaltVane : Block.Sunlens)
  }
})
