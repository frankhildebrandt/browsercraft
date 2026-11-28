import { definePrefab } from '../../prefab-design'
import { rootApproach, rootBridge } from '../../parts/root-bridge'
import { rootPlatform, type CanopyRole } from '../../parts/root-platform'

export default definePrefab({
  lore: { stories: [
    'Eine Trägerin stieg hier mit einem gebrochenen Korb auf. Oben fehlte das halbe Saatgut. Im Sommer bezeichnete eine Reihe heller Blüten ihren ganzen Weg.',
  ] },
  id: 'expedition-root-perches', name: 'Wurzelsteigen', site: 'forest', family: 'expedition-perches',
  profile: { width: 7, length: 8, height: 12, groundProbeReach: 14, maxGroundRelief: 8 }, trimOffset: 3, landmark: true }, p => {
  const count = p.appearance('Plattformen', [2, 3, 4])
  const first = p.appearance('Einstiegshöhe', [3, 4, 5])
  const rise = p.appearance('Stufen je Brücke', [1, 2])
  const route = p.appearance('Brückenlauf', ['Gerade Folge', 'Zickzack links', 'Zickzack rechts'])
  const condition = p.appearance('Wurzeldichte', ['Junges Geflecht', 'Überwachsen', 'Ausgedünnt'])
  const curvedRoof = p.appearance('Kronendach', ['Steiles Dach', 'Flaches Dach']) === 'Steiles Dach'
  p.describe('Kronenhöhe', first + (count - 1) * rise)
  const side = route === 'Gerade Folge' ? 0 : route === 'Zickzack links' ? -1 : 1
  const landings = Array.from({ length: count }, (_, i) => ({ x: i ? side * (i % 2 ? 3 : -3) : 0,
    z: p.length - 3 - i * 5, deck: first + i * rise }))
  for (const [i, landing] of landings.entries()) {
    const role: CanopyRole = i === count - 1 ? 'store' : i === 0 ? 'landing' : i === 1 ? 'garden' : 'lookout'
    p.place(rootPlatform, [landing.x, landing.deck, landing.z], { role, width: role === 'store' ? 3 : 2,
      condition, curvedRoof, fruit: 2 + Math.floor(p.roll(311) * 4) })
    if (i) rootBridge(p, landings[i - 1], landing)
  }
  rootApproach(p, landings[0])
})
