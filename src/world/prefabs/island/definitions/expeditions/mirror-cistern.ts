import { definePrefab } from '../../prefab-design'
import { gaugingBasin } from '../../parts/mirror-cistern/basin'
import { mirrorChamber } from '../../parts/mirror-cistern/chamber'
import { karstRose } from '../../parts/mirror-cistern/rose'
import { cisternFloor, lanternCourt, marbleDescent } from '../../parts/mirror-cistern/stepwell'

export default definePrefab({
  id: 'mirror-cistern', name: 'Spiegelzisterne unter der Karstrose', family: 'mirror-cistern', site: 'field',
  landmark: true, infill: true, residents: ['potter'], trimOffset: 0,
  profile: { width: 14, length: 12, height: 23, groundProbeReach: 15, faceUphill: true, maxGroundRelief: 8, requiresAccess: true },
  lore: { stories: [
    'Als der Brunnen im Quellgarten trocken blieb, gab der Rat dem Sommer die Schuld. Meret stieg unter die Rose und öffnete den Zulauf. Noch vor Mittag standen alle drei Silberaugen unter Wasser. Am selben Abend fanden sie den Schutt im alten Dorfrohr.',
    'Meret ließ aus den Bechern des Rates drei Silberaugen hämmern. Du siehst sie im trockenen Becken. Kipp den kleinen Spiegel, bis die Augen leuchten. Dann dreh den Verteiler auf. Wenn das Wasser jedes Auge erreicht, reicht der Vorrat bis morgen. In der Truhe stehen drei Krüge für den Heimweg.',
  ] },
}, p => {
  const petals = p.appearance('Äußere Blütenblätter', [5, 7])
  const form = p.appearance('Blütenform', ['Schalenrose', 'Kelchrose'])
  const half = p.appearance('Gewölbehalbweite', [8, 10])
  lanternCourt(p)
  p.place(mirrorChamber, [0, cisternFloor, 0], half)
  p.place(gaugingBasin, [0, cisternFloor, 0], undefined)
  marbleDescent(p)
  p.place(karstRose, [0, 0, -4], { petals, reach: form === 'Schalenrose' ? 14 : 11, rise: form === 'Schalenrose' ? 7 : 12 })
})
