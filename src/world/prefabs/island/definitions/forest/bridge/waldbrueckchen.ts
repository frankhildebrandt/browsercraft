import { Block } from '../../../../../block-ids'
import { woodlandBed } from '../../../parts/wet-woodland-bed'
import { woodlandPlanks } from '../../../parts/woodland-planks'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Das Waldbrückchen war nur so breit wie ein Kinderkarren. Darauf schob eine Kräuterfrau einmal den verwundeten Förster heim. Er verbreiterte es später um genau eine helfende Hand.',
  ] },
  id: 'bridge-5', name: 'Waldbrückchen', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 3, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2 }, trimOffset: 4,
}, p => {
  const bed = p.appearance('Bachbett', ['Wasserlauf', 'Kiesrinne', 'Moosbett'])
  const w = (p.appearance('Stegbreite', [3, 5]) - 1) / 2
  const l = (p.appearance('Steglänge', [7, 9, 11]) - 1) / 2
  const rill = (p.appearance('Rinnenbreite', [3, 5]) - 1) / 2
  const railing = p.appearance('Geländer', ['Beidseitig', 'Einseitig'])
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  const lining = bed === 'Moosbett' ? Block.MossCobble : bed === 'Kiesrinne' ? Block.FjordShingle : Block.Mud

  p.place(woodlandBed, [0, 0, 0], { halfWidth: w + 2, halfLength: rill, lining, wet: bed === 'Wasserlauf' })
  p.place(woodlandPlanks, [0, 0, 0], { halfWidth: w, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) > rill, rails: railing === 'Beidseitig' ? [-1, 1] : [-1], weathered: worn })
  for (const side of [-1, 1]) {
    p.post(side * (w + 1), 0, side * l, p.palette.stone)
    p.lantern(side * (w + 1), 1, side * l)
  }
  p.post(w + 1, 0, l, p.palette.stone)
  p.cell(w + 1, 1, l, Block.RopeCoil)
})
