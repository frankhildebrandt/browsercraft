import { Block, Item } from '../../../../../block-ids'
import { pierCanopy, workingPier } from '../../../parts/working-pier'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Aus jedem Stück Schwemmholz baute die Besitzerin einen anderen Hocker. Nach der Sturmflut erkannte ein Nachbar auf seiner Sitzfläche die eingeritzten Initialen seiner Haustür.',
  ] },
  id: 'stilt-house-2', name: 'Schwemmholzschuppen', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: { width: 4, length: 4, height: 7, groundProbeReach: 7, faceWater: true }, trimOffset: 1,
}, p => {
  const w = (p.appearance('Breite', [7, 9]) - 1) / 2
  const l = (p.appearance('Länge', [7, 9]) - 1) / 2
  const side = p.appearance('Holzseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const wall = p.appearance('Wandaufbau', ['Offener Schuppen', 'Geteerte Wetterwand']) === 'Geteerte Wetterwand'
  const steep = p.appearance('Dach', ['Flacher Giebel', 'Steiler Giebel']) === 'Steiler Giebel'
  const weathered = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  const stacks = p.appearance('Holzstapel', [2, 3])
  workingPier(p, w, l, weathered)
  p.place(pierCanopy, [0, 1, -1], { halfWidth: w, halfLength: l - 1, wall: wall ? side : 0, steep })
  for (let i = 0; i < stacks; i++) {
    const z = 1 - l + i
    p.cell(side * (w - 1), 1, z, p.palette.beam)
    p.cell(side * (w - 2), 1, z, Block.Driftwood)
  }
  p.cell(side * (w - 2), 1, l - 1, Block.Driftwood)
  p.cell(side * (w - 1), 1, l - 1, Block.RopeCoil)
  p.cell(-side * (w - 1), 1, 0, Block.Bench)
  p.cell(-side * (w - 1), 1, 1, Block.CeramicJug)
  p.treasure(-side * (w - 1), 1, 1 - l, [{ id: Block.Driftwood, count: stacks },
    { id: Item.Rod, count: 4 }, { id: Block.RopeCoil, count: 1 }])
})
