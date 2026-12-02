import { definePrefab } from '../../prefab-design'
import { millHouse, millingRooms } from '../../parts/klopfstein/house'
import { millRace, wheelGallery } from '../../parts/klopfstein/race'

export default definePrefab({
  id: 'klopfstein-mill', name: 'Zweiradmühle am Klopfstein', family: 'alpine-watermill', site: 'field',
  landmark: true, infill: 'afterTrails', residents: ['villager'], trimOffset: 0,
  profile: { width: 14, length: 13, height: 17, groundProbeReach: 12, maxGroundRelief: 8, faceUphill: true, requiresAccess: true },
  lore: { stories: [
    'Als der Pflasterer die Schwelle neu legte, ließ Anna den lockeren Stein absichtlich stehen. Jetzt klopft er mit, wenn die drei Stampfen ihre Hübe versetzen. Vom Nachbarhaus schickt man dann die Kinder mit der Gerste herüber.',
    'Hol aus der Korntruhe zwei Handvoll. Auf der Galerie findest du links die Garbe für den Mahlstein, rechts das Gerstenmaß für den Stampftrog. Heb draußen die zugehörige Schütze. Drinnen kannst du Windkorn mahlen oder Graugerste schälen. Gib das Wasser hinterher wieder frei für die nächste Schicht.',
  ] },
}, p => {
  const twins = p.appearance('Radstube', ['Zwei Giebelhauben', 'Lange Laube']) === 'Zwei Giebelhauben'
  millHouse(p, twins)
  millRace(p)
  wheelGallery(p, twins)
  millingRooms(p)
})
