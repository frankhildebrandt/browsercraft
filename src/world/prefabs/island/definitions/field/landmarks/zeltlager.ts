import { definePrefab } from '../../../prefab-design'
import { campCourt, campCourtLevel, sleepingTent } from '../../../parts/wayside-camp'

const pitches = {
  'Um die Feuerstelle': [[-8, 0, 3], [8, 0, 1], [0, -8, 0], [-7, 8, 3]],
  'Zu beiden Seiten des Wegs': [[-7, -6, 0], [7, -4, 0], [-7, 3, 0], [7, 5, 0]],
  'Im Windschatten': [[-8, -5, 0], [0, -8, 0], [8, -5, 0], [8, 4, 1]],
} as const

export default definePrefab({
  lore: { stories: [
    'Eine Familie ließ hier ihr kleinstes Zelt für Nachkommende stehen. Ein Jahr später fand sie es ausgebessert und doppelt so groß vor. Fremde hatten jede Nacht etwas angenäht.',
  ] },
  id: 'landmark-zeltlager', name: 'Zeltlager am Wanderweg', site: 'field', family: 'camp-landmark', landmark: true,
  profile: { width: 11, length: 11, height: 5, groundProbeReach: 14 }, trimOffset: 3 }, p => {
  const camp = p.appearance('Lagerform', ['Um die Feuerstelle', 'Zu beiden Seiten des Wegs', 'Im Windschatten'])
  const count = p.appearance('Zelte', [2, 3, 4])
  const width = (p.appearance('Zeltbreite', [5, 7]) - 1) / 2
  const ochre = p.appearance('Plane', ['Helles Leinen', 'Ocker']) === 'Ocker'
  const worn = p.appearance('Zustand', ['Aufgeschlagen', 'Verlassen']) === 'Verlassen'
  p.place(campCourt, [0, campCourtLevel(p), 0], { worn, windbreak: camp === 'Im Windschatten' })
  for (const [index, [x, z, facing]] of pitches[camp].slice(0, count).entries()) {
    p.place(sleepingTent, [x, 0, z], { halfWidth: width, halfLength: index % 2 ? 2 : 3, ochre: index % 2 ? !ochre : ochre,
      repaired: worn && index % 2 === 0 }, facing)
  }
})
