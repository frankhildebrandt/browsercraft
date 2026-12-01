import { definePrefab } from '../../prefab-design'
import { hourArchive } from '../../parts/shadow-dial/archive'
import { dialCourt, readingWing } from '../../parts/shadow-dial/court'
import { meridianStair } from '../../parts/shadow-dial/meridian'

export default definePrefab({
  id: 'shadow-dial', name: 'Haus der wandernden Stunde', family: 'shadow-dial', site: 'field',
  landmark: true, residents: ['stargazer'], trimOffset: 1,
  profile: { width: 15, length: 14, height: 25, groundProbeReach: 16, maxGroundRelief: 7, requiresAccess: true },
  lore: { stories: [
    'Sila führte zwei Spalten im Lohnbuch. Links standen die Stunden mit Schatten, rechts die Schichten im Staub. Wenn der Zahlmeister die rechte Spalte strich, bezahlte sie die Schleifer aus ihrer eigenen Truhe. Suche im Archiv nach der Sonne vom Treppenfirst.',
    'Im ersten Staubsommer verweigerte der Zahlmeister den Schleifern ihren Lohn. Ohne Schatten, sagte er, sei keine Stunde vergangen. Sila zählte die Schichten im Dunkeln weiter. Unter der goldenen Sonne im Bücherregal liegt noch ihr Vorrat für trübe Tage.',
  ] },
}, p => {
  const rise = p.appearance('Meridiantreppe', [12, 16])
  const span = p.appearance('Quadrantenausladung', [10, 13])
  const cabinet = p.appearance('Sonnenfach', ['Linker Schrank', 'Rechter Schrank'])
  dialCourt(p, span)
  meridianStair(p, rise)
  for (const side of [-1, 1]) readingWing(p, side, span)
  hourArchive(p, cabinet === 'Linker Schrank' ? -2 : 2)
})
