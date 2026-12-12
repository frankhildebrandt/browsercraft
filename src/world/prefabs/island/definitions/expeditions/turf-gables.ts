import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { backRooms } from '../../parts/turf-gables/back-rooms'
import { frontHouses } from '../../parts/turf-gables/front-houses'
import { turfMound } from '../../parts/turf-gables/mound'
import { gableYard } from '../../parts/turf-gables/yard'

const gables = { Kalkweiß: Block.LifeboatPlanking, 'Birke natur': Block.BirchBoards, Ocker: Block.OchrePanel } as const
const growths = { Wiese: Block.AlpineTurf, Moos: Block.Moss, Heide: Block.HeatherTurf } as const

export default definePrefab({
  id: 'expedition-turf-gables', name: 'Giebelzeile am Sodengang', family: 'turf-gables', site: 'field',
  landmark: true, residents: ['villager', 'baker'], trimOffset: 0,
  profile: { width: 17, length: 16, height: 9, groundProbeReach: 15, maxGroundRelief: 5, faceUphill: 'back', requiresAccess: true },
  lore: { stories: [
    'Fünf Giebel stehen zum Hof, dahinter ist alles Gras. Die Wände sind aus Soden, weil es im Hain kaum brauchbaren Stein gibt, nur der Fuß ist gemauert. Wenn eine Wand sackt, sticht man neue Soden und setzt sie an dieselbe Stelle.',
    'Der Gang ist dunkel und so schmal, dass man die Ellbogen anlegt. Die Hebamme zählte ihre Schritte bis zur hinteren Stube. Es waren dreizehn, bei Eile elf.',
    'Gegessen wird in der hinteren Stube auf dem Bett, jeder aus seiner eigenen Schale. In der Speisekammer steht für Reisende eine Schale mehr. Sie ist die einzige ohne Kerbe am Rand.',
  ] },
}, p => {
  const boards = gables[p.appearance('Giebelfarbe', ['Kalkweiß', 'Birke natur', 'Ocker'])]
  const growth = growths[p.appearance('Dachbewuchs', ['Wiese', 'Moos', 'Heide'])]
  const door = p.appearance('Hintertür', ['Rechts', 'Links']) === 'Links' ? -1 : 1
  turfMound(p, { growth })
  frontHouses(p, { boards })
  backRooms(p, { boards, door })
  gableYard(p, { growth })
})
