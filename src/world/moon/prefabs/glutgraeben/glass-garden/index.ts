import { Block } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { bellFlower, daisy, seedHead, sprout, tulip, type Melting } from './blossoms'
import { END, path, shards } from './path'
import { kiln, pavilion, workplace } from './pavilion'

const honey: Melting = { body: Block.Rimeglass, tip: Block.AmberClay }
const frost: Melting = { body: Block.FrostBeacon, tip: Block.Rimeglass }
const violet: Melting = { body: Block.Rimeglass, tip: Block.LitLeyRune }
/** The glass of the daisy and the bell, of the tulip and of the dandelion with the sprouts. */
const meltings = { Honig: [honey, violet, frost], Seelenfeuer: [frost, honey, violet], Violett: [violet, frost, honey] } as const

/** Where young glass has come up beside the path. */
const shoots = [[-4, 9], [8, 4], [5, 14], [-8, 3], [-6, -10], [4, -13]] as const

const design = definePrefab({
  id: 'mond-glasgarten', name: 'Garten aus Glas', family: 'glass-garden', site: 'field', trimOffset: 0,
  profile: { width: END, length: END, height: 22, groundProbeReach: END, requiresAccess: true },
  lore: { stories: [
    'Die Stillen hatten keine Samen. Also zogen sie sich einen Garten aus Glas, jede Blüte in einem einzigen Zug, und der Ofen wärmte dabei die Hände.',
    'Nele Ambros hat jede Blume vermessen und ins Pflanzenbuch eingetragen. In der Spalte „Gießen“ steht überall dasselbe: „Besser nicht.“',
    'Ein einziges Mal ist eine Blüte gesprungen. Man hörte es bis zur Station, obwohl hier oben niemand etwas hören kann.',
  ] },
}, p => {
  const [lead, answer, small] = meltings[p.appearance('Schmelze', ['Honig', 'Seelenfeuer', 'Violett'])]
  const side = p.appearance('Margerite', ['links', 'rechts']) === 'links' ? -1 : 1
  path(p)
  pavilion(p)
  kiln(p)
  workplace(p, small.tip)
  for (const [x, z] of shoots) p.place(sprout, [x, 0, z], { ...small, height: Math.floor(p.roll(30, x, z) * 3) })
  p.place(daisy, [12 * side, 0, 9], { ...lead, height: 22 })
  p.place(tulip, [-12 * side, 0, 10], { ...answer, height: 14 })
  p.place(bellFlower, [-12 * side, 0, -13], { ...lead, height: 11 })
  if (p.appearance('Bruch', ['keiner', 'eine Blüte']) === 'keiner') p.place(seedHead, [12 * side, 0, -10], { ...small, height: 16 })
  else p.place(shards, [12 * side, 0, -10], small.body)
})

export default {
  design, siting: plain(15, 18), pads: [{ halfWidth: END, halfLength: END, blend: 6 }],
} satisfies LunarPrefab
