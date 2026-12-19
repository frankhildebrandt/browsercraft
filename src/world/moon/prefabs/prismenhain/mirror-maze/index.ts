import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { avenue, felled } from '../avenue'
import { clearing } from '../clearing'
import { grown } from '../minerals'
import { deadEnds, heart } from './court'
import { Maze } from './maze'
import { EAST, FRONT, TOWER } from './plan'
import { lookout, platform, portal } from './tower'
import { panes, passages } from './walls'

const approach = { x: 0, half: 4, from: FRONT + 1, to: FRONT + 23 }

const design = definePrefab({
  id: 'mond-spiegellabyrinth', name: 'Das Labyrinth der Spiegel', family: 'moon-maze', site: 'field', trimOffset: 0,
  profile: { width: EAST, length: FRONT, height: TOWER.top + 7, groundProbeReach: 16, requiresAccess: true },
  lore: { stories: [
    'Die Stillen schickten ihre Kinder hinein, sobald sie sehen konnten, und warteten oben auf dem Turm. Rufen ging nicht. Man blinkte.',
    'Tamo Reck verließ sich auf die Regel mit der rechten Hand an der Wand. Nach zwei Stunden saß Tamo in einer Sackgasse und aß zu Mittag. Das Gedeck steht noch dort.',
    'Im Logbuch steht unter dem Plan des Labyrinths: „Vom Turm aus ganz einfach.“ Ilva Sorn hat den Satz unterstrichen und „Von unten nicht“ danebengeschrieben.',
  ] },
}, p => {
  const maze = new Maze(step => p.roll(100 + step))
  const glass = panes[p.appearance('Glas', ['Klar', 'Violett', 'Türkis'])]
  const { mineral } = grown(p)
  passages(p, maze, { glass, mineral })
  heart(p, mineral)
  deadEnds(p, maze)
  portal(p, mineral)
  p.place(lookout, [TOWER.x, 0, TOWER.z], mineral)
  p.place(platform, [TOWER.x, 0, TOWER.z], mineral)
  avenue(p, approach)
})

export default { design, siting: clearing(20, 24), pads: [{ halfWidth: 15, halfLength: FRONT + 1, blend: 5 }, felled(approach)] } satisfies LunarPrefab
