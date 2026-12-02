import { definePrefab } from '../../prefab-design'
import { rockDepot } from '../../parts/kehrbogen/gallery'
import { arcade, bend } from '../../parts/kehrbogen/spans'

export default definePrefab({
  id: 'alpen-kehrbogen', name: 'Kehrbogen der roten Lore', family: 'kehrbogen', site: 'mountain',
  landmark: true, infill: 'afterTrails', trimOffset: 0, residents: ['miner'],
  profile: { width: 15, length: 24, height: 18, groundProbeReach: 23, faceUphill: true, maxGroundRelief: 22, requiresAccess: true },
  lore: { stories: [
    'Als der Hang im Frühjahr abging, blieb das letzte Stück Gleis vor dem Fels in der Luft hängen. Sera zeichnete mit einem Stück Rötel einen Bogen auf den Werkstattboden. Der Baumeister wollte eine Gerade. Jetzt hängt sein Lot am krummen Gleis, und jede Lore kommt trocken an.',
    'Geh auf den Bögen bis in die Felsgalerie. Der messinggelbe Hebel zieht die rote Lore über die Depotweiche vom Streckengleis an die Kisten. Leg ihn zurück, wenn die nächste Schicht anrollt.',
  ] },
}, p => {
  const bed = Math.min(...[0, -4, -8].map(z => p.ground(bend(z), z)))
  const bank = Math.max(...[-12, -16, -20].map(z => p.ground(8, z)))
  if (bank < bed) return
  const span = p.appearance('Gewölbe', ['Drei kurze Bögen', 'Zwei weite Bögen']) === 'Drei kurze Bögen' ? 8 : 12
  arcade(p, span)
  p.place(rockDepot, [8, 8, -12], span === 12)
})
