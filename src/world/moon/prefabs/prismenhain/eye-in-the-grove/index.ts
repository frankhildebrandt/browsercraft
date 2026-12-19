import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { avenue, felled } from '../avenue'
import { clearing } from '../clearing'
import { bulb, viewingFloor } from './chamber'
import { FRONT, RING } from './plan'
import { iris, irises, lashes, lens, rim, shutters, spikes } from './ring'
import { beam, court, niches } from './spectrum'
import { dais, flight, stem } from './stairs'

const approach = { x: 0, half: 5, from: FRONT, to: FRONT + 34 }

const design = definePrefab({
  id: 'mond-auge-im-hain', name: 'Das Auge im Hain', family: 'moon-eye', site: 'field', trimOffset: 0, landmark: true,
  profile: { width: 20, length: 26, height: RING.y + RING.radius + 9, groundProbeReach: 20, requiresAccess: true },
  lore: { stories: [
    'Die Stillen haben den Hain hier gelichtet, damit das Auge etwas zu sehen hat. Geblinzelt hat es seither nicht.',
    'Weißes Licht geht hinein, sieben Farben kommen heraus. In jede Nische stellten die Stillen etwas, das in genau dieser Farbe am schönsten war. Über die sechste Nische wurden sie sich offenbar nicht einig und legten alles hinein.',
    'Jorin Falk notierte in der Kammer: „An der Rückwand steht die Erde auf dem Kopf. Optisch ist das einwandfrei. Ich habe trotzdem eine Stunde lang den Kopf schief gehalten.“',
  ] },
}, p => {
  const look = irises[p.appearance('Iris', ['Silber', 'Amethystglas', 'Gold'])]
  const twist = shutters[p.appearance('Blende', ['Wirbel', 'Gegenwirbel', 'Strahlenkranz'])]
  const lash = spikes[p.appearance('Wimpern', ['Amethyst', 'Silber', 'Runeneis'])]
  court(p)
  dais(p)
  stem(p)
  rim(p)
  iris(p, look, twist)
  lashes(p, lash)
  bulb(p)
  lens(p)
  flight(p)
  viewingFloor(p)
  beam(p)
  niches(p)
  avenue(p, approach)
  p.access(0, FRONT + 1)
})

export default { design, siting: clearing(20, 28), pads: [{ halfWidth: 20, halfLength: 25, blend: 5 }, felled(approach)] } satisfies LunarPrefab
