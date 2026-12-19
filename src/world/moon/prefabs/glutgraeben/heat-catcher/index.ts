import { Block } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { controlRoom } from './cabin'
import { turbineHall } from './hall'
import { boilers, turbine, workbench } from './machinery'
import { bore, pipework } from './pipes'
import { condenser } from './towers'

const sheets = { Zinn: Block.TinPlate, Kupfer: Block.BeatenCopper, Patina: Block.OxidizedCopper }
const patches = { Segeltuch: Block.CanvasOchre, Bootsplanken: Block.LifeboatPlanking, Sturmblech: Block.StormCopper }
const pipes = { Ocker: Block.FunnelPlate, Rostrot: Block.AntifoulingPlate }

const design = definePrefab({
  id: 'mond-waermefaenger', name: 'Wärmefänger', family: 'heat-catcher', site: 'field', trimOffset: 0,
  profile: { width: 17, length: 14, height: 16, groundProbeReach: 16, requiresAccess: true },
  lore: { stories: [
    'Tamo Reck bohrte acht Meter tief und stieß auf Wärme. Für den Bericht an Ilva Sorn reichte ein Satz: „Wir haben jetzt eine Heizung, die niemand bezahlen muss.“',
    'Der linke Boiler heißt Martha, der rechte auch. So musste beim Fluchen niemand nachsehen, welcher es war.',
    'Das Dach gab in der dritten Woche nach. Geflickt wurde mit allem, was nicht gerade gebraucht wurde. Seitdem tropft es dort nicht mehr, was auf einem Mond ohne Regen allerdings keine Leistung ist.',
  ] },
}, p => {
  const sheet = sheets[p.appearance('Dach', ['Zinn', 'Kupfer', 'Patina'])]
  turbineHall(p, { sheet, patch: patches[p.appearance('Flicken', ['Segeltuch', 'Bootsplanken', 'Sturmblech'])] })
  boilers(p)
  turbine(p)
  workbench(p)
  bore(p)
  pipework(p, pipes[p.appearance('Rohre', ['Ocker', 'Rostrot'])])
  condenser(p, { x: 12, z: -9, height: 17, lean: 0 })
  condenser(p, { x: 13, z: 1, height: 12, lean: p.appearance('Schieflage', ['keine', 'ein Kühlturm']) === 'keine' ? 0 : 1 })
  if (p.appearance('Kühltürme', ['zwei', 'drei']) === 'drei') condenser(p, { x: -13, z: -9, height: 10, lean: 0 })
  controlRoom(p, sheet)
})

export default {
  design, siting: plain(15, 18), pads: [{ halfWidth: 18, halfLength: 15, blend: 7 }], turn: 2,
} satisfies LunarPrefab
