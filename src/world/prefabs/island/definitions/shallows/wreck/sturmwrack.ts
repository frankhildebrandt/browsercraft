import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { boatFrame } from '../../../parts/boat-frame'

export default definePrefab({
  lore: { stories: [
    'Aus dem Sturmwrack bargen die Leute nasses Segeltuch. Sie nähten daraus ein Dach fürs Bootshaus. Bei schlechtem Wetter schlief endlich auch das Rettungsboot trocken.',
  ] },
  id: 'wreck-6', name: 'Sturmwrack', family: 'wreck', site: 'shallows',
  profile: { width: 3, length: 7, height: 9, groundProbeReach: 7, minimumWaterDepth: 4 }, trimOffset: 5,
}, p => {
  const { y, side, l } = boatFrame(p, 'stern', 3, 5)
  const canvas = p.appearance('Segelfarbe', ['Ocker', 'Natur']) === 'Ocker' ? Block.CanvasOchre : Block.CanvasLinen
  p.box(0, y + 1, 3, 0, y + 4, 3, p.palette.beam)
  p.box(-1, y + 4, 3, side * 6, y + 4, 3, p.palette.beam)
  for (let i = 1; i <= 5; i++) {
    const fall = i === 3 ? 1 : i % 2 === 0 ? 2 : 3
    p.box(side * i, y + 4 - fall, 3, side * i, y + 3, 3, canvas)
  }
  p.box(-3, y + 3, l - 1, 3, y + 3, l, Block.TarredTimber)
  p.cell(0, y + 4, l, Block.Binnacle)
  p.treasure(-side, y + 1, 1, [{ id: canvas, count: 4 }, { id: Block.RopeCoil, count: 2 }])
})
