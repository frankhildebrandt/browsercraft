import { definePrefab } from '../../../prefab-design'
import { appenzellFarm, farmProfile } from '../../../parts/appenzell/farm'

export default definePrefab({
  id: 'appenzell-kreuzfirsthof', name: 'Appenzeller Kreuzfirsthof', family: 'appenzell-farm', site: 'field',
  landmark: true, infill: 'afterTrails', repeatable: true, residents: ['farmer'], trimOffset: 0, profile: { ...farmProfile, height: 15 },
  lore: { stories: [
    'Die Stube schaut übers Tal. Wenn am Nachmittag der Schatten vom Giebel das Tennstor erreicht, ruft Mina die Heuer zum Essen. Die nassen Rechen dürfen mit in den Stall, die nassen Schuhe bleiben auf der Schwelle.',
  ] },
}, p => appenzellFarm(p, 'Kreuzfirst'))
