import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { entranceSteps } from '../../../parts/entrance-steps'
import { mosaicFloor } from '../../../parts/mosaic-villa/mosaic-floor'
import { villaPeristyle } from '../../../parts/mosaic-villa/peristyle'
import { villaWing, type VillaUse } from '../../../parts/mosaic-villa/wing'

export default definePrefab({
  lore: { stories: [
    'Im Mosaik fehlt ein heller Stein. Die Bauherrin gab ihn dem Kind des Setzers mit, damit es der kranken Mutter zu Hause die Farbe des fertigen Hofs zeigen konnte.',
  ] },
  id: 'landmark-mosaikvilla', name: 'Villa mit Mosaikhof', site: 'field', family: 'field-landmark',
  profile: { width: 11, length: 11, height: 9, groundProbeReach: 15, maxGroundRelief: 8 }, trimOffset: 0, landmark: true }, p => {
  const { width: w, length: l } = p
  const layout = p.appearance('Villaform', ['Paarflügel', 'Versetzte Galerie', 'Winkelhof'])
  const rooms = p.appearance('Villenräume', [4, 5, 6, 7, 8])
  const motif = p.appearance('Mosaikmotiv', ['Reiher', 'Fisch', 'Sonnenrad'])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Verstaubt', 'Verlassen'])
  const old = p.appearance('Baualter', ['Alter Kalksteinflügel', 'Jüngerer Travertinhof']) === 'Alter Kalksteinflügel'
  const glass = p.appearance('Fensterfarbe', ['Bernstein', 'Seegrün']) === 'Bernstein' ? Block.AmberAbbeyWindow : Block.TealAbbeyWindow
  const roofColor = p.appearance('Dachdeckung', ['Tonziegel', 'Schiefer', 'Kupfer'])
  const roof = roofColor === 'Tonziegel' ? Block.ClayRoof : roofColor === 'Schiefer' ? Block.SlateRoof : Block.CopperRoof
  const side = p.appearance('Speiseflügel', [-1, 1])
  const gate = layout === 'Paarflügel' ? 0 : side * 2
  const stone = old ? Block.LimestoneAshlar : Block.TravertineTile
  const trim = old ? Block.MarbleFrieze : Block.OchreTile
  p.describe('Torachse', gate)
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, Block.TravertineTile)
  p.box(-w + 1, 1, -l + 1, w - 1, 3, l - 1, Block.Air)
  p.box(gate - 1, 0, 5, gate + 1, 0, l, Block.MarbleTiles)
  p.place(villaPeristyle, [0, 0, 0], { trim, roof, length: l, gate })
  p.place(mosaicFloor, [0, 0, 0], { motif, covered: (x, z) => x === 0 && z === 0 ||
    condition !== 'Gepflegt' && Math.abs(x) + Math.abs(z) < 6 && p.roll(875, x, z) < (condition === 'Verlassen' ? .48 : .2) })
  for (const x of [-3, 3]) {
    p.cell(x, 1, -l + 2, Block.StonePlanter)
    p.cell(x, 2, -l + 2, p.palette.growth)
  }
  p.box(-1, -1, -l + 1, 1, 0, -l + 3, Block.MarbleTiles)
  p.cell(0, 0, -l + 2, Block.Water)

  const bands = [l - 4, 2, -3, -l + 3]
  const sides = bands.map(z => [side, z])
  const opposite = [...bands].reverse().map(z => [-side, z])
  const lots = layout === 'Winkelhof' ? [...sides, ...opposite] : layout === 'Versetzte Galerie'
    ? sides.flatMap((lot, i) => [lot, opposite[i]]) : bands.flatMap(z => [[side, z], [-side, z]])
  const roles: readonly VillaUse[] = ['dining', 'archive', 'bath', 'guest', 'craft', 'garden', 'guest', 'garden']
  for (const [i, [bank, z]] of lots.slice(0, rooms).entries()) {
    const x = bank * (w - 3)
    p.box(bank * 6, 0, z - 1, x, 0, z + 1, Block.MarbleTiles)
    p.place(villaWing, [x, 0, z], { use: roles[i], stone, trim, roof, glass, worn: condition === 'Verlassen' }, bank < 0 ? 3 : 1)
  }
  p.place(entranceSteps, [gate - 1, 0, l], { width: 2 })
})
