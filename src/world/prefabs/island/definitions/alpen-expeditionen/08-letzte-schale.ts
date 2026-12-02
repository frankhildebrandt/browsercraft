import { definePrefab } from '../../prefab-design'
import { hospiceHouse } from '../../parts/letzte-schale/house'
import { prayerRoof } from '../../parts/letzte-schale/roof'
import { passKitchen, pilgrimsTable, prayerRoom } from '../../parts/letzte-schale/rooms'

export default definePrefab({
  id: 'alpen-letzte-schale', name: 'Hospiz zur letzten Schale', family: 'passhospiz', site: 'mountain',
  profile: { width: 14, length: 10, height: 22, groundProbeReach: 14, maxGroundRelief: 12, requiresAccess: true },
  trimOffset: 3, landmark: true, infill: 'afterTrails', residents: ['innkeeper'],
  lore: { stories: [
    'Nela nimmt sich auf dem Pass immer Zeit für die Langsamen. Einmal kam sie mit einem Jungen herein, dessen Schuhe sie unter ihrem Mantel aufgetaut hatte. Da war der Topf schon leer. Seitdem bleibt die letzte Schale zugedeckt.',
    'Ihr Sitz steht am violetten Tuch. Nimm die zugedeckte Schale aus der Truhe beim Küchenofen, trag sie zum freien Gedeck und stell sie auf das Tuch. Heb den Docht daneben an. Wenn Nela um die Kehre biegt, sieht sie das Licht.',
  ] },
}, p => {
  const tower = p.appearance('Kapellendach', ['Dachreiter', 'Quergiebel']) === 'Dachreiter'
  p.foundation(13, 5)
  hospiceHouse(p)
  prayerRoof(p, tower)
  passKitchen(p)
  pilgrimsTable(p)
  prayerRoom(p)
})
