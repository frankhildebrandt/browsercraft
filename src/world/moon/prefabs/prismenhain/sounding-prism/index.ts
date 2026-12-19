import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { avenue, felled } from '../avenue'
import { clearing } from '../clearing'
import { grown } from '../minerals'
import { DISC, bowls, ripples } from './ground'
import { crystalNest, splitObelisk, tuningFork } from './shapes'

const shapes = { Stimmgabel: tuningFork, 'Schwebender Obelisk': splitObelisk, Kristallnest: crystalNest }
const approach = { x: 0, half: 3, from: DISC + 1, to: DISC + 15 }

const design = definePrefab({
  id: 'mond-klangprisma', name: 'Klangprisma', family: 'moon-sound', site: 'field', trimOffset: 0,
  profile: { width: DISC, length: DISC, height: 19, groundProbeReach: DISC, requiresAccess: true },
  lore: { stories: [
    'Wer die Schalen anschlägt, hört einen Ton. Die Stillen hörten ihn nicht. Sie legten die Hand auf den Boden und wussten Bescheid.',
    'Jorin Falk hat alle drei Prismen nacheinander angeschlagen. Auf der Station fiel dabei jedes Mal derselbe Löffel vom Tisch.',
    'Der Kristall ist älter als der Boden, auf dem er steht. Jemand hat ihn also hergetragen. Die Schleifspuren hören nach einem Schritt auf.',
  ] },
}, p => {
  const { mineral } = grown(p)
  ripples(p, mineral.body)
  shapes[p.appearance('Gestalt', ['Stimmgabel', 'Schwebender Obelisk', 'Kristallnest'])](p, mineral)
  bowls(p, p.appearance('Tonfolge', ['steigend', 'fallend']) === 'fallend')
  avenue(p, approach)
  p.access(0, DISC + 1)
})

export default {
  design, siting: clearing(8), pads: [{ halfWidth: DISC + 1, halfLength: DISC + 1, blend: 5 }, felled(approach)], copies: 3, distinct: 'Gestalt',
} satisfies LunarPrefab
