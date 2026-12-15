import { Block } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import { definePrefab } from '../../prefab-design'
import { court } from '../../parts/windtower-counting-house/court'
import { HouseFrame } from '../../parts/windtower-counting-house/plan'
import { furnish } from '../../parts/windtower-counting-house/rooms'
import { windTower } from '../../parts/windtower-counting-house/tower'
import { courtHouse, upperMajlis } from '../../parts/windtower-counting-house/walls'

const infills = { Stuckputz: Block.PlasterMolding, Perlmuttstein: regionalBlockIds.perlenlagune, Elfenbeinfliese: Block.IvoryTile } as const
const panes = { Bernstein: Block.RootAmberGlass, Grün: Block.RootGreenGlass, Violett: Block.RootVioletGlass } as const

export default definePrefab({
  id: 'expedition-windtower-counting-house', name: 'Zählhaus am Windturm', family: 'windtower-counting-house', site: 'field',
  landmark: true, residents: ['curio', 'villager'], trimOffset: 0,
  profile: { width: 10, length: 11, height: 21, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  lore: { stories: [
    'Der Windturm hat acht Schlitze, und einer zieht immer. Die Siebstube liegt an seinem Fuß, weil dort keine Hand schwitzt. Eine nasse Hand, sagen die Sortierer, macht jede Perle ein Sieb größer.',
    'Das obere Geschoss kam erst dazu, als die Zunft ihr Geld zurückhatte. Die bunten Scheiben über den Fenstern sind zum Prüfen da. Durch sie sieht man, ob eine Perle einen Stich hat.',
    'Im Hof wächst eine Palme aus dem Loch, das für den Brunnen gegraben wurde. Der Brunnen kam daneben. Wer das Haus fegt, fegt um beide herum.',
  ] },
}, p => {
  const infill = infills[p.appearance('Putzfelder', ['Stuckputz', 'Perlmuttstein', 'Elfenbeinfliese'])]
  const glass = panes[p.appearance('Glasband', ['Bernstein', 'Grün', 'Violett'])]
  const side = p.appearance('Windturm', ['links hinten', 'rechts hinten']) === 'links hinten' ? 1 : -1
  const frame = new HouseFrame(p, side), style = { infill, glass }
  courtHouse(frame, style)
  upperMajlis(frame, style)
  windTower(frame, style)
  court(frame)
  furnish(frame)
})
