import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { listeningDish } from '../../parts/echo-wall/dish'
import { echoGround, sandDrifts } from '../../parts/echo-wall/ground'
import type { EchoPlan } from '../../parts/echo-wall/layout'
import { listenerRoom } from '../../parts/echo-wall/listener-room'
import { crownStair, mirrorWall } from '../../parts/echo-wall/mirror'

const finishes = {
  Kalkschlämme: { skin: Block.Limewash, weathered: false },
  Elfenbeinfliese: { skin: Block.IvoryTile, weathered: false },
  'Verwitterter Putz': { skin: Block.Limewash, weathered: true },
} as const

export default definePrefab({
  id: 'expedition-echo-wall', name: 'Horchmauer am zweiten Ruf', family: 'echo-wall', site: 'field',
  landmark: true, infill: 'afterTrails', islandChance: 1, residents: ['warden', 'villager'], trimOffset: 0,
  profile: { width: 18, length: 9, height: 15, groundProbeReach: 11, maxGroundRelief: 12, faceUphill: true, requiresAccess: true },
  lore: { stories: [
    'Als die Kesselfrau zu alt zum Führen war, ließ sie am Rand der Senke eine Wand aus Gips gießen. Wer am Rufstein die Strophe singt, bekommt sie von der Wand zurück. Abgebogen wird erst, wenn auch die Antwort verhallt ist.',
    'Die große Schale hört weiter als die Wand. Darunter sitzt die Horcherin und zählt die Karawanen an den Glocken der Leittiere. Bei Sandwind hört sie nur ihren eigenen Kessel.',
    'Hinter der Wand geht man durch die Streben wie durch ein Lied, eine Strebe für jede Zeile. An einer Stelle stehen sie weiter auseinander. Dort hat die Kesselfrau ihre Stube gebaut.',
  ] },
}, p => {
  const side = p.appearance('Horchschale', ['Rechts der Wand', 'Links der Wand']) === 'Rechts der Wand' ? -1 : 1
  const long = p.appearance('Wandlänge', ['23 Blöcke', '19 Blöcke']) === '23 Blöcke'
  const finish = finishes[p.appearance('Wandhaut', ['Kalkschlämme', 'Elfenbeinfliese', 'Verwitterter Putz'])]
  const plan: EchoPlan = { half: long ? 11 : 9, side }
  echoGround(p, plan)
  mirrorWall(p, plan, finish)
  listenerRoom(p, plan)
  crownStair(p, plan)
  listeningDish(p, plan)
  if (finish.weathered) sandDrifts(p, plan)
})
