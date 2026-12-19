import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { cavern, cavernWall, farShore } from './cavern'
import { CROWN, derrick, windscreen } from './derrick'
import { hut } from './hut'
import { CAVERN, SHELF } from './plan'
import { descent, drillString, lookout, shaft } from './shaft'
import { coreRack, mouth, winch } from './yard'

const YARD = 17
const paints = { Ocker: Block.FunnelPlate, Rostrot: Block.OxbloodPanel, Kobalt: Block.BlueCeramic }
const screens = { Leinen: Block.CanvasLinen, Petrol: Block.TealHide, keiner: undefined }
const plants = { Laternentang: Block.Lanternweed, Sternquell: Block.Starwort, Gezeitenblüte: Block.TideBlossom }

const design = definePrefab({
  id: 'mond-tiefenbohrung', name: 'Tiefenbohrung Sorn', family: 'moon-expedition', site: 'field', trimOffset: 0,
  profile: { width: YARD, length: YARD, height: CROWN, groundProbeReach: YARD, requiresAccess: true },
  lore: { stories: [
    'Geplant waren zwölf Meter. Bei dreizehn sagte Tamo Reck: „Noch einen.“ Das sagte Tamo zweiundzwanzig Mal.',
    'Die dunklen Streifen im Bohrkern sind Asche. Jorin Falk zählte drei davon und schrieb an den Rand: „Drei sehr schlechte Jahre. Danach wieder Schnee.“',
    'Die Krone steht knapp über dem Wasser. Als der Bohrer anhielt, summte der See denselben Ton weiter. Ilva Sorn ließ die Winde festsetzen und den Schlüssel in den Schacht werfen.',
  ] },
}, p => {
  const steel = paints[p.appearance('Anstrich', ['Ocker', 'Rostrot', 'Kobalt'])]
  const cloth = screens[p.appearance('Windschutz', ['Leinen', 'Petrol', 'keiner'])]
  cavernWall(p)
  cavern(p, plants[p.appearance('Seepflanzen', ['Laternentang', 'Sternquell', 'Gezeitenblüte'])])
  shaft(p, steel)
  derrick(p, steel)
  if (cloth) windscreen(p, cloth)
  drillString(p, CROWN - 1)
  descent(p, steel)
  lookout(p)
  farShore(p)
  mouth(p)
  p.place(hut, [14, 0, 0], steel)
  p.place(winch, [-12, 0, -4], steel)
  p.place(coreRack, [-14, 0, 3], undefined)
  p.access(-3, 13)
  p.treasure(0, SHELF + 1, CAVERN.z - CAVERN.radius + 2, [{ id: Item.Sapphire, count: 3 }, { id: Item.Crystal, count: 4 },
    { id: Item.TitaniumPick, count: 1 }, { id: Block.Starwort, count: 2 }])
})

export default {
  design, siting: plain(16, 24), pads: [{ halfWidth: YARD + 1, halfLength: 13, blend: 8 }],
} satisfies LunarPrefab
