import { Block } from '../../../../../block-ids'
import { dryingShelter, firingOven, kilnYard } from '../../../parts/kiln-yard'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Eine Töpferin drückte versehentlich ihren Daumen in den nassen Henkel. Der alte Fischer konnte den Krug damit endlich sicher greifen. Sie ließ die Mulde fortan in jedem Stück.',
  ] },
  id: 'kiln-5', name: 'Töpferstätte', family: 'kiln', residents: ['potter'], site: 'field',
  profile: { width: 5, length: 5, height: 8, groundProbeReach: 7, requiresAccess: true }, trimOffset: 4,
}, p => {
  const w = (p.appearance('Hofbreite', [11, 13]) - 1) / 2
  const l = (p.appearance('Hoftiefe', [11, 13]) - 1) / 2
  const layout = p.appearance('Töpferhof', ['Werkbank links', 'Werkbank rechts', 'Längshof'])
  const furnace = p.appearance('Ofenform', ['Kuppel', 'Flaschenofen'])
  const racks = p.appearance('Trockenplätze', [2, 3])
  const weathered = p.appearance('Erhaltungszustand', ['Frisch ausgebessert', 'Rußgeschwärzt']) === 'Rußgeschwärzt'
  const roof = p.appearance('Dachdeckung', ['Tonziegel', 'Schiefer']) === 'Tonziegel' ? Block.ClayRoof : Block.SlateRoof
  const x = layout === 'Werkbank links' ? 3 : layout === 'Werkbank rechts' ? -3 : 0
  const longitudinal = x === 0
  kilnYard(p, w, l, p.palette.stone)
  p.place(firingOven, [x, 0, longitudinal ? 2 - l : -2], { body: 'round', brick: Block.FlemishBrick,
    flue: furnace === 'Kuppel' ? 5 : 8, weathered })
  p.place(dryingShelter, [x > 0 ? -3 : 3, 0, longitudinal ? 2 : 0], {
    ware: 'pottery', racks, roof,
    stock: [{ id: Block.RedClay, count: 8 }, { id: Block.Coal, count: 3 }, { id: Block.CeramicJug, count: 1 }],
  })
})
