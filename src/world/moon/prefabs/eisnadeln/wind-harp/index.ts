import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { bowls, dais, melodies, toneStones } from './dais'
import { frame, type Finish } from './frame'
import { DAIS } from './plan'
import { strungLight } from './strings'

const finishes = {
  Runeneis: { body: Block.Rimeglass, edge: Block.PolishedObsidian },
  Nachteis: { body: Block.BlackfrostIron, edge: Block.SilverRelief },
  Schneemarmor: { body: Block.Marble, edge: Block.SlateAshlar },
} satisfies Record<string, Finish>
const lights = { Leykristall: Block.LeyLight, Goldprisma: Block.LitTidePrism, Laternen: Block.HangingLantern }

const design = definePrefab({
  id: 'mond-eisharfe', name: 'Die Windharfe', family: 'moon-instrument', site: 'field', trimOffset: 0,
  profile: { width: DAIS.radius, length: DAIS.radius, height: 33, groundProbeReach: DAIS.radius, requiresAccess: true },
  lore: { stories: [
    'Auf einem Mond ohne Luft weht kein Wind. Die Stillen bauten die Harfe trotzdem. Sie spielt, sobald irgendwo auf dem Mond jemand auftritt.',
    'Tamo Reck hat die Saiten gestimmt, mit einem Schraubenschlüssel und viel Geduld. In der Nacht darauf war alles wieder wie vorher, nur der Schlüssel lag poliert auf der Stufe.',
    'Nele Ambros saß oft unter dem Bogen. Wer die Hand auf das Eis legt, spürt den tiefsten Ton im Ellenbogen. Für den höchsten, schrieb Nele, brauche man gute Zähne.',
  ] },
}, p => {
  const finish = finishes[p.appearance('Rahmen', ['Runeneis', 'Nachteis', 'Schneemarmor'])]
  const light = lights[p.appearance('Saiten', ['Leykristall', 'Goldprisma', 'Laternen'])]
  dais(p, Block.Rimeglass)
  toneStones(p, melodies[p.appearance('Klangsteine', ['Tonleiter', 'Welle', 'Ruf'])], finish.body, Block.FrostBeacon)
  frame(p, finish)
  strungLight(p, light)
  bowls(p)
  p.box(11, 2, 0, 13, 4, 3, Block.Air)
  p.cell(12, 5, 0, Block.FrostBeacon)
  p.treasure(12, 2, 0, [{ id: Item.SilverIngot, count: 4 }, { id: Item.Opal, count: 2 }, { id: Block.ResonanceBowl, count: 1 }])
})

export default {
  design, siting: plain(14, 24), pads: [{ halfWidth: DAIS.radius + 3, halfLength: DAIS.radius + 1, blend: 8 }],
} satisfies LunarPrefab
