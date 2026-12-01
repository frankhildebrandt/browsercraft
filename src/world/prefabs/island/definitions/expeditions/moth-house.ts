import { definePrefab } from '../../prefab-design'
import { boardApproach } from '../../parts/board-approach'
import { mothCabin } from '../../parts/moth-house/cabin'
import { antennae, wingPair } from '../../parts/moth-house/wings'

export default definePrefab({
  id: 'expedition-moth-house', name: 'Nachtfalterhaus der Dochtzählerin', family: 'moth-house',
  landmark: true, infill: true, site: 'forest', residents: ['stargazer'], trimOffset: 1,
  profile: { width: 15, length: 7, height: 17, groundProbeReach: 17, maxGroundRelief: 7, requiresAccess: true },
  lore: { stories: [
    'Bei Nebel verwechselten die Köhler ihre Fenster mit den Irrlichtern. Edda spannte ein Laken zwischen zwei Dochte. Die Falter setzten sich darauf und ließen zwei helle Augen frei. An diesem Augenpaar fanden alle heim.',
    'Edda schrieb für jede Nacht die Zahl der abgebrannten Dochte an, nie die Zahl der Falter. „Wenn ich mich verzähle, friert einer draußen.“ Zieh am Messinggriff zwischen den Flügeln. Im Fach liegt ihr Vorrat für die nächste Nacht.',
  ] },
}, p => {
  const span = p.appearance('Spannweite', [29, 35])
  const rise = p.appearance('Flügelanstieg', [5, 9])
  const teeth = p.appearance('Fühlerkämme', [2, 3])
  mothCabin(p, p.length)
  wingPair(p, (span - 1) / 2, rise)
  antennae(p, p.length, teeth)
  boardApproach(p, { start: p.length + 3 })
})
