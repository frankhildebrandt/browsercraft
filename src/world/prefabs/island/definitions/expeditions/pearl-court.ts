import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { pearlBay, type PearlBayUse } from '../../parts/pearl-court/pearl-bay'

export default definePrefab({
  lore: { stories: [
    'Die Taucher fanden im Perlenhof einen durchlöcherten Becher. Ein alter Fischer erkannte darin das Sieb, mit dem seine Mutter noch die kleinsten Perlen vor dem Abfluss gerettet hatte.',
    'Die ersten Taucher ließen hier ein Seil durchs Wasser laufen. Ein kurzer Ruck hieß „noch Luft“, zwei hießen „zieh mich heim“.',
  ] },
  id: 'expedition-pearl-court', name: 'Versunkener Perlenhof', site: 'reef', family: 'expedition-reef',
  profile: { width: 7, length: 7, height: 5, groundProbeReach: 9, maxGroundRelief: 10 }, trimOffset: 1, landmark: true }, p => {
  const { width: w, length: l } = p
  const depth = p.appearance('Beckenstufe', [1, 2])
  const rooms = p.appearance('Riffkammern', [2, 3, 4])
  const layout = p.appearance('Hofplan', ['Zentralbecken', 'Geteilte Höfe', 'Offene Rifframpe'])
  const glass = p.appearance('Glasfarbe', ['Seegrün', 'Veilchen']) === 'Seegrün' ? Block.TealAbbeyWindow : Block.VioletAbbeyWindow
  const border = p.appearance('Mosaik', ['Gezeitenwellen', 'Muschelband']) === 'Gezeitenwellen' ? Block.TideMosaic : Block.ShellRelief
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Versandet', 'Aufgebrochen'])
  const mirror = p.appearance('Bergungslager', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const floor = -depth

  p.foundation(w, l, Block.TideLimestone, floor - 1)
  p.box(-w, floor, -l, w, 0, l, Block.TideLimestone)
  p.box(-3, floor, -l + 2, 3, floor, l - 2, border)
  p.box(-3, floor + 1, -l + 2, 3, 3, l - 2, Block.Water)
  p.box(-1, 0, -l, 1, 0, -l + 1, border)
  p.box(-1, 0, l - 1, 1, 0, l, border)
  p.box(-1, 1, -l, 1, 3, l, Block.Water)
  for (const z of [-l, l]) {
    for (const x of [-2, 2]) {
      p.box(x, 1, z, x, 2, z, Block.TideLimestone)
      p.cell(x, 4, z, Block.LitTidePrism)
    }
    p.box(-2, 3, z, 2, 3, z, Block.ShellRelief)
    p.cell(0, 4, z, Block.ShellRelief)
    p.box(-1, floor + 1, z - Math.sign(z), 1, 0, z - Math.sign(z), Block.TideLimestone)
  }
  if (layout === 'Geteilte Höfe') p.box(-3, 2, 0, 3, 2, 0, Block.ShellRelief)
  if (layout === 'Offene Rifframpe') {
    p.box(3, floor, 0, w, floor, 0, border)
    p.box(3, floor + 1, 0, w, 3, 0, Block.Water)
  }
  for (const x of [-3, 3]) for (const z of [-3, 2]) {
    p.cell(x, floor + 1, z, condition === 'Versandet' ? Block.CoralSand : z < 0 ? Block.TubeCoral : Block.TideBlossom)
  }
  p.cell(-2, floor + 1, -1, Block.DriftPearl)
  p.cell(2, floor + 1, -1, Block.PearlClam)

  const near = layout === 'Zentralbecken' ? 3 : 4
  const far = layout === 'Geteilte Höfe' ? -2 : -3
  const bays = [[mirror, far], [-mirror, near], [mirror, near], [-mirror, far]]
  const uses: readonly PearlBayUse[] = ['store', 'oysters', 'calibration', 'marker']
  for (const [i, [side, z]] of bays.slice(0, rooms).entries()) {
    const x = side * (w - 2), y = i % 2 === 0 ? floor : 0
    p.box(side * 3, y, z, x, y, z, border)
    p.box(side * 3, y + 1, z, x, y + 2, z, Block.Water)
    p.place(pearlBay, [x, y, z], { use: uses[i], glazed: glass, worn: condition === 'Aufgebrochen',
      count: 2 + Math.floor(p.roll(453, side, z) * 4) }, side < 0 ? 3 : 1)
  }
})
