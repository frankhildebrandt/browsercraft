import { definePrefab } from '../../prefab-design'
import { starHouse } from '../../parts/plaster-stars/house'

export default definePrefab({
  id: 'alpen-putzsterne', name: 'Haus der drei Putzsterne', family: 'painted-engadine-house', site: 'mountain',
  landmark: true, infill: 'afterTrails', trimOffset: 0, residents: ['potter'],
  profile: { width: 10, length: 14, height: 17, maxGroundRelief: 20, groundProbeReach: 16, requiresAccess: true },
  lore: { stories: [
    'Als der nasse Kalk gefror, riss Seraina ihr Sternenband in drei Teile. Die Schwalbe nahm sie mit in die Stube, die Sonne blieb am Karrenweg, die Ähre hing sie in die Scheune. Ihr Lehrling durfte erst ans nächste Haus, wenn die Ranke draußen wieder von einem Rand zum andern lief.',
    'Schau auf die drei Putzfelder neben dem Tor. Die kleinen Sterne stehen unter der großen Sonne. Wende das Holz unter der richtigen Werkprobe in Stube, Sulèr oder Scheune. Folge der Ranke über beide Fugen und drücke draußen den Prüfstempel über dem Gesellenfach.',
  ] },
}, p => {
  const oriel = p.appearance('Hausform', ['Erkerhaus mit Querheustock', 'Langhaus mit Längsscheune']) === 'Erkerhaus mit Querheustock'
  const state = p.appearance('Wendeschablonen', [1, 2, 3, 4, 5, 6])
  const level = Math.max(-7, Math.min(0, p.ground(2, 11)))
  p.describe('Erdgeschosslage', level)
  p.place(starHouse, [0, level, 0], { oriel, state })
})
