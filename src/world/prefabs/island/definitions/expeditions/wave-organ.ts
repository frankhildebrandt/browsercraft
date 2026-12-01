import { definePrefab } from '../../prefab-design'
import { organConsole } from '../../parts/wave-organ/console'
import { tideHall } from '../../parts/wave-organ/hall'
import { windPipe } from '../../parts/wave-organ/pipes'
import { organFootbridge, waveIntakes } from '../../parts/wave-organ/quay'

export default definePrefab({
  id: 'wave-organ-house', name: 'Wellenorgel am Schiefen Atem', family: 'wave-organ', site: 'shallows',
  landmark: true, residents: ['harbormaster'], trimOffset: 0,
  profile: { width: 15, length: 5, height: 32, groundProbeReach: 5, faceWater: true, waterBody: 'ocean', requiresAccess: true },
  lore: { stories: [
    'In der Nacht, als der grüne Turm umknickte, suchte Lotsin Eske mit einem Blasebalg nach den Hohlräumen im Rumpf ihres gestrandeten Kutters. Am anderen Ufer hörte ihr Bruder jeden Stoß. Die verbogenen Rohre kamen auf das neue Haus.',
    'Wenn die Boote im Nebel auf Antwort warten, spielt die Wache erst den Bordun, dann die Terz und zuletzt die Quinte. Drei fallende Töne bedeuten, dass der Kies vor der Einfahrt wandert. Die Kinder der Werft üben beides auf dem Heimweg.',
  ] },
}, p => {
  const count = p.appearance('Pfeifen', [5, 7])
  const side = p.appearance('Windwurf', ['Backbord', 'Steuerbord']) === 'Backbord' ? -1 : 1
  const lean = p.appearance('Ausladung', [3, 6])
  const span = (count - 1) * 2 + 3, depth = p.length
  tideHall(p, { span, depth })
  organConsole(p, { span, depth })
  for (let i = 0; i < count; i++) {
    p.place(windPipe, [side * (4 * i - span + 3), 8, 1],
      { rise: 5 + 2 * i, lean: Math.max(1, Math.round(lean * (i + 1) / count)), side })
  }
  waveIntakes(p, span, depth)
  organFootbridge(p, depth)
})
