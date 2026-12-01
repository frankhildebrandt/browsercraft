import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { keelRoof, podDavit } from '../../parts/seed-shipyard/canopy'
import { seedCabin } from '../../parts/seed-shipyard/cabin'
import { nurseryBarge, tidalLanding } from '../../parts/seed-shipyard/landing'

export default definePrefab({
  id: 'expedition-seed-shipyard', name: 'Saatwerft am Keimkahn', family: 'expedition-seed-shipyard',
  site: 'shallows', landmark: true, residents: ['gardener', 'fisher'], trimOffset: 3,
  profile: { width: 14, length: 5, height: 15, groundProbeReach: 13, waterBody: 'ocean', faceWater: true },
  lore: { stories: [
    'Als der Sturm Mienes Garten fortspülte, fand sie drei ihrer Keime im aufgegebenen Boot ihres Bruders. Zwei nahm sie mit an Land. Um den dritten baute sie die erste Saatwerft.',
    'Wer hier von einer Überfahrt heimkommt, legt einen Keim in die Truhe. Geht wieder ein Garten verloren, fährt der nächste Kahn mit einem Stück Ufer an Bord hinaus.',
  ] },
}, p => {
  const side = p.appearance('Liegeplatz', ['Backbord', 'Steuerbord']) === 'Backbord' ? -1 : 1
  const pods = p.appearance('Keimwiegen', [1, 2])
  const tip = p.appearance('Dachspitze', [2, 4])
  p.place(seedCabin, [0, 2, 0], { length: p.length })
  p.place(keelRoof, [0, 7, 0], { length: p.length, tip })
  p.place(tidalLanding, [0, 0, p.length], { side })
  p.place(nurseryBarge, [side * 12, 0, p.length - 1], { side })
  p.place(podDavit, [side * 5, 0, -2], { side, pods })
  for (const z of [-p.length + 1, p.length - 1]) for (const bank of [-1, 1]) {
    const x = bank * 4
    p.box(x, 0, z, x, 6, z, Block.MangroveLog)
    p.box(x, 2, z, x + bank, 3, z, Block.MangroveLog)
    p.box(x + bank, 1, z, x + bank * 2, 2, z, Block.MangroveLog)
    p.box(x + bank * 2, 0, z, x + bank * 3, 1, z, Block.MangroveLog)
    p.post(x + bank * 3, 0, z, Block.MangroveLog)
  }
})
