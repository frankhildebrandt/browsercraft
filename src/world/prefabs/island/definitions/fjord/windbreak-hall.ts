import { Block } from '../../../../block-ids'
import { entranceSteps } from '../../parts/entrance-steps'
import { defineLandmark } from '../../parts/building/landmark'

export default defineLandmark({
  lore: { stories: [
    'Als die Sturmflut stieg, hing die Leiter zum Hocheingang noch innen. Ein Segelmacher warf ein Tau übers Dach. Von da an blieb immer ein Ende bis zum Boden lose.',
  ] },
  id: 'fjord-windbreak-hall', name: 'Windwehr mit Hocheingang', site: 'mountain', family: 'fjord-hall',
  size: [8, 7], levels: 2, storey: 5, facades: ['Gesims', 'Loggia'], roofs: ['Walmdach', 'Satteldach'],
  interior: ['Lesesaal', 'Lager'], trim: Block.TarredTimber, roofTiles: [Block.SlateRoof, Block.LarchRoof] }, (p, { w, l }) => {
  const watch = p.appearance('Vorwerke', ['Zwei Türme', 'Seewarte'])
  const courtZ = l + 3
  for (const side of watch === 'Zwei Türme' ? [-1, 1] : [p.roll(29) > .5 ? -1 : 1]) {
    const x = (w - 2) * side
    p.post(x, 3, courtZ, Block.FjordStonework)
    p.box(x - 1, 0, courtZ - 1, x + 1, 0, courtZ + 1, Block.FjordStonework)
    p.box(x - 1, 4, courtZ - 1, x + 1, 4, courtZ + 1, Block.TarredTimber)
    p.cell(x, 5, courtZ, Block.FjordBeacon)
    p.box(Math.min(x, side * 3), 0, courtZ, Math.max(x, side * 3), 1, courtZ, Block.FjordStonework)
    p.cell(side * 3, 2, courtZ, Block.KnotworkStone)
  }
  p.box(-1, 0, l + 1, 1, 0, courtZ, Block.KnotworkStone)
  p.place(entranceSteps, [-1, 0, courtZ], { width: 2 })
})
