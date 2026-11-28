import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { rootApproach } from '../../parts/root-bridge'
import { sporeWing, type SporeRoom } from '../../parts/spore-wing'

export default definePrefab({
  lore: { stories: [
    'Die Zimmerleute flochten ein Band um jeden fertigen Pfahl. Nach der ersten Flut blieben nur die violetten Bänder trocken. Genau so hoch liegt heute der Laufsteg.',
  ] },
  id: 'expedition-spore-boardwalk', name: 'Sporenpfahlwerk', site: 'field', family: 'expedition-boardwalk',
  profile: { width: 8, length: 8, height: 8, groundProbeReach: 12, maxGroundRelief: 7 }, trimOffset: 2, landmark: true }, p => {
  const deck = p.appearance('Steghöhe', [2, 3, 4])
  const count = p.appearance('Gartenflügel', [2, 3, 4])
  const layout = p.appearance('Stegverlauf', ['Gabelung', 'Rundweg', 'Doppelsteg'])
  const fungus = p.appearance('Sporendach', ['Karmin', 'Schleier']) === 'Karmin' ? Block.GroundSpore : Block.VeilMushroom
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Überwachsen', 'Lückenhaft'])
  const side = p.appearance('Pilzarchiv', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const { length: l, palette: { wood, beam } } = p
  p.box(-1, deck, -l, 1, deck, l, wood)
  for (const x of [-1, 1]) for (const z of [-l, 0, l]) p.post(x, deck - 1, z, beam)
  for (const x of [-2, 2]) for (const z of [-l + 1, 0, l - 1]) {
    p.post(x, deck, z, Block.RootWicker)
    p.cell(x, deck + 1, z, Block.SporeLantern)
  }

  const a = layout === 'Doppelsteg' ? -5 : -3, b = layout === 'Rundweg' ? 5 : 3
  const sockets = [[side * 6, a], [-side * 6, b], [side * 6, b], [-side * 6, a]]
  const roles: readonly SporeRoom[] = ['archive', 'garden', 'drying', 'lookout']
  for (const [i, [x, z]] of sockets.slice(0, count).entries()) {
    p.box(0, deck, z - 1, x, deck, z + 1, wood)
    p.post(Math.sign(x) * 3, deck - 1, z, beam)
    p.place(sporeWing, [x, deck, z], { room: roles[i], fungus, worn: condition === 'Lückenhaft',
      overgrown: condition === 'Überwachsen' }, x < 0 ? 3 : 1)
  }
  if (layout !== 'Gabelung') {
    for (const sign of layout === 'Rundweg' ? [-1, 1] : [side]) {
      const x = sign * 3
      for (const z of [a, b]) p.box(0, deck, z - 1, x + sign, deck, z + 1, wood)
      p.box(x, deck, a, x + sign, deck, b, wood)
      p.post(x + sign, deck - 1, 0, beam)
      p.post(x + sign * 2, deck, 0, Block.RootWicker)
      p.cell(x + sign * 2, deck + 1, 0, fungus)
    }
  }
  rootApproach(p, { x: 0, z: l - 1, deck })
})
