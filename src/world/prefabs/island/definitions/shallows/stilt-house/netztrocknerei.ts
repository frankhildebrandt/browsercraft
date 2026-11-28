import { Block, Item } from '../../../../../block-ids'
import { dryingRack, pierCanopy, workingPier } from '../../../parts/working-pier'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Zwischen den trocknenden Netzen lernte ein Mädchen Knoten im Halbdunkel unterscheiden. Jahre später löste sie bei Nacht die verklemmte Schleppleine eines ganzen Fangs.',
  ] },
  id: 'stilt-house-5', name: 'Netztrocknerei', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: { width: 4, length: 4, height: 6, groundProbeReach: 7, faceWater: true }, trimOffset: 4,
}, p => {
  const w = (p.appearance('Breite', [7, 9]) - 1) / 2
  const l = (p.appearance('Länge', [7, 9]) - 1) / 2
  const arrangement = p.appearance('Netzanordnung', ['Seitengalerien', 'Quer zum Steg'])
  const racks = p.appearance('Trockengestelle', [2, 3])
  const wide = (arrangement === 'Seitengalerien' || racks === 3) &&
    p.appearance('Netzbreite', ['Schmale Netze', 'Breite Netze']) === 'Breite Netze'
  const weathered = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  workingPier(p, w, l, weathered)
  p.place(pierCanopy, [0, 1, 1 - l], { halfWidth: w - 1, halfLength: 1, wall: 0, steep: false })
  for (const side of [-1, 1]) {
    if (arrangement === 'Seitengalerien') {
      p.place(dryingRack, [side * w, 1, 1], { span: wide ? 2 : 1, weathered }, 1)
    } else {
      p.place(dryingRack, [side * (w - 1), 1, 1], { span: 1, weathered })
    }
  }
  if (racks === 3) p.place(dryingRack, [0, 1, -l], { span: wide ? 2 : 1, weathered })
  p.cell(2 - w, 1, 1 - l, Block.Bench)
  p.treasure(w - 2, 1, 1 - l, [{ id: Block.DryingNet, count: 2 }, { id: Block.RopeCoil, count: 2 }, { id: Item.Rod, count: 3 }])
  p.cell(2 - w, 1, l, Block.RopeCoil)
})
