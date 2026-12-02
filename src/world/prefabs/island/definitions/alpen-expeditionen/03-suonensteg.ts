import { definePrefab } from '../../prefab-design'
import { cliffFlume, hillsideStairs } from '../../parts/suonensteg/cliff'
import { meadowTerraces, waterHouse } from '../../parts/suonensteg/water-house'

export default definePrefab({
  id: 'suonensteg', name: 'Suonensteg am Dursthang', family: 'suone', site: 'mountain',
  landmark: true, infill: 'afterTrails', residents: ['gardener'], trimOffset: 0,
  profile: { width: 18, length: 14, height: 21, groundProbeReach: 12, maxGroundRelief: 11, faceUphill: true, requiresAccess: true },
  lore: { stories: [
    'In Vrenis erstem Sommer am Dursthang hatte das Heu schon knisternde Spitzen. Auf der Krautwiese hing die letzte Garbe noch grün am Pfahl. Vreni kerbte zwei Striche in ihren Messstab. Seither bekommt jede Wiese einen eigenen Lauf.',
    'Vom Inselweg hörst du den Kännel über dir. Geh die Stufen hoch und am Seil entlang bis zum Quellmaul. In der Stube stehen zwei Schützen. Der Krug gehört zur Krautwiese, die Garbe zum Heu. Heb eine Schütze und sieh durch die offenen Gefache, wie weit das Wasser kommt.',
  ] },
}, p => {
  const high = p.appearance('Felsfassung', ['Hornkanzel', 'Gedeckte Lehne']) === 'Hornkanzel'
  cliffFlume(p, high)
  waterHouse(p, high)
  meadowTerraces(p)
  hillsideStairs(p)
})
