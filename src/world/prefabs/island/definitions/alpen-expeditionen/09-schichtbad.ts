import { Block as B } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { echoRooms } from '../../parts/schichtbad/echo'
import { lightCourts } from '../../parts/schichtbad/light-courts'
import { bathShell } from '../../parts/schichtbad/stonework'
import { bathingRoom, sourceNiche } from '../../parts/schichtbad/water'
import { landwardSteps } from '../../parts/signal-station/quarters'

export default definePrefab({
  id: 'alpen-schichtbad', name: 'Schichtbad an der Quellfuge', family: 'thermal-bath', site: 'field',
  landmark: true, infill: 'afterTrails', trimOffset: 0,
  profile: { width: 13, length: 16, height: 18, groundProbeReach: 14, maxGroundRelief: 8, requiresAccess: true },
  lore: { stories: [
    'Als der Bach unter den Platten verschwand, legte Ada nachts ihre Hand auf den Stein. Zwei Fugen sangen. Die dritte blieb trocken. Die Steinbrecher ließen genau diese Lage stehen. Im Bad trägt sie bis heute das Dach.',
    'Schlage im hohen Vorraum die beiden Schalen an. Zähle die hellen Striche in ihren Nischen. Hinter dem Durchlass beim kleinen Bad stehen drei Schalen. Gib den beiden mit demselben Ruf eine Stimme. Am Klangweiser hörst du, ob das Wasser antwortet.',
  ] },
}, p => {
  const tall = p.appearance('Dachlandschaft', ['Hohe Klangwarte', 'Breiter Terrassenflügel']) === 'Hohe Klangwarte'
  const silent = p.appearance('Stumme Lage', [0, 1, 2])
  bathShell(p, tall)
  lightCourts(p, tall)
  bathingRoom(p, tall ? 1 : -1)
  echoRooms(p, silent)
  sourceNiche(p)
  p.place(landwardSteps, [0, 0, 16], { run: 1, stair: B.SlateAshlarStairs, footing: B.BathQuartzite })
})
