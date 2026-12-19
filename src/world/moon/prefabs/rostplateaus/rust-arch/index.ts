import { Block as B } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { OFFERING, offering } from './offering'
import { rock } from './rock'
import { pigments, signs } from './signs'

const gifts = { Krug: B.CeramicJug, Glocke: B.MourningBell, Perlmuschel: B.PearlShell }

const design = definePrefab({
  id: 'mond-rostbogen', name: 'Rostbogen', family: 'rust-arch', site: 'field', trimOffset: 0,
  profile: { width: 9, length: 6, height: 16, groundProbeReach: 7, requiresAccess: true },
  lore: { stories: [
    'Der Wind, der diesen Stein geschliffen hat, weht schon lange nicht mehr. Die Stillen haben seinen Weg mit Zeichen nachgezogen, damit er zurückfindet.',
    'In der Schale lag ein Wurstbrot, noch eingewickelt. Auf dem Papier steht in Tamo Recks Handschrift: „Falls jemand kommt.“',
    'Nele Ambros legte die Hand auf das unterste Zeichen und zog sie schnell zurück. Es war warm, und daneben passte genau noch eine Hand hin.',
  ] },
}, p => {
  const shape = p.appearance('Form', ['Windbogen', 'Pilzfelsen', 'Wackelstein'])
  const face = rock(p, shape, p.seed ^ p.x ^ p.z)
  signs(p, shape, face, pigments[p.appearance('Zeichen', ['Sterne', 'Flechtband', 'Sternlicht'])])
  offering(p, gifts[p.appearance('Gabe', ['Krug', 'Glocke', 'Perlmuschel'])])
  p.access(0, OFFERING + 4)
})

export default {
  design, copies: 3, distinct: 'Form', siting: plain(8, 8), pads: [{ halfWidth: 8, halfLength: 8, blend: 4 }],
} satisfies LunarPrefab
