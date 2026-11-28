import { Block } from '../../../../../block-ids'
import { dryingShelter, firingOven, kilnYard } from '../../../parts/kiln-yard'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Im linken Ofen rissen die Ziegel, rechts hielten sie. Die Lehrlinge tauschten ihre Plätze und entdeckten ein Loch im Zug. Den ersten heilen Satz teilten sie untereinander.',
  ] },
  id: 'kiln-7', name: 'Doppelter Ziegelofen', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 6, length: 6, height: 8, groundProbeReach: 8, requiresAccess: true }, trimOffset: 6,
}, p => {
  const w = (p.appearance('Hofbreite', [13, 15]) - 1) / 2
  const layout = p.appearance('Brennkammern', ['Geteilte Wand', 'Zwei Kammern', 'Versetzte Kammern'])
  const racks = p.appearance('Trockenplätze', [2, 3])
  const weathered = p.appearance('Erhaltungszustand', ['Frisch ausgebessert', 'Rußgeschwärzt']) === 'Rußgeschwärzt'
  const brick = p.appearance('Mauerwerk', ['Roter Ziegel', 'Bernsteinklinker']) === 'Roter Ziegel' ? Block.FlemishBrick : Block.HoneyClinker
  const x = layout === 'Geteilte Wand' ? 2 : w - 2
  kilnYard(p, w, 6, p.palette.stone)
  for (const side of [-1, 1]) {
    const z = side === 1 && layout === 'Versetzte Kammern' ? -1 : -3
    const flue = p.appearance(side < 0 ? 'Linker Abzug' : 'Rechter Abzug', [6, 7, 8])
    p.place(firingOven, [side * x, 0, z], { body: 'square', brick, flue, weathered })
  }
  p.place(dryingShelter, [0, 0, 4], { ware: 'bricks', racks, roof: weathered ? Block.SlateRoof : Block.ClayRoof,
    stock: [{ id: Block.RedClay, count: 12 }, { id: Block.Coal, count: 4 }, { id: Block.Brick, count: 3 }],
  })
})
