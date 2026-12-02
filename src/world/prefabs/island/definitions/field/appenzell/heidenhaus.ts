import { definePrefab } from '../../../prefab-design'
import { appenzellFarm, farmProfile } from '../../../parts/appenzell/farm'

export default definePrefab({
  id: 'appenzell-heidenhaus', name: 'Appenzeller Heidenhaus', family: 'appenzell-farm', site: 'field',
  landmark: true, infill: 'afterTrails', repeatable: true, residents: ['farmer'], trimOffset: 0, profile: { ...farmProfile, height: 11 },
  lore: { stories: [
    'Hinter der langen Fensterzeile legte Elsi früher ihr fein gesponnenes Garn ins Tageslicht. Noch heute steht ein Stuhl am hellsten Platz. Von dort sieht man unter derselben Traufe das Heu einfahren.',
  ] },
}, p => appenzellFarm(p, 'Durchfirst'))
