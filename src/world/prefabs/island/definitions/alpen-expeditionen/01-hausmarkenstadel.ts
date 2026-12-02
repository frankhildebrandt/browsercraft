import { definePrefab } from '../../prefab-design'
import { staddleFrame, timberHall } from '../../parts/housemark/shell'
import { threshingFloor } from '../../parts/housemark/threshing-floor'

export default definePrefab({
  id: 'alpen-hausmarkenstadel', name: 'Stadel der verlorenen Hausmarke', family: 'housemark-granary',
  site: 'mountain', landmark: true, infill: 'afterTrails', trimOffset: 0, residents: ['farmer'],
  profile: { width: 10, length: 14, height: 20, groundProbeReach: 15, maxGroundRelief: 20, requiresAccess: true },
  lore: { stories: [
    'Im Föhn lösten sich die Zettel von den letzten Garben. Mine schnitt ihre Gabel in den Bindriemen, Andri die Brücke. Sie trugen ihr Korn unter ein Dach. Am Abend zählten die Kinder die Quittierlichter durch die Ritzen.',
    'In der Truhe gleich links vom Eingang liegt eine Garbe. Vergleiche ihre Kerbe mit den beiden hängenden Kerbhölzern. Stell die Garbe auf den Sockel unter ihrem Zeichen und drück das Holz. Brennt die Lampe, ist die Ernte verbucht.',
  ] },
}, p => {
  const tall = p.appearance('Speicherform', ['Hoher Lüfterstadel', 'Breite Langtenne']) === 'Hoher Lüfterstadel'
  const fork = p.appearance('Bindriemen', ['Gabelkerbe', 'Brückenkerbe']) === 'Gabelkerbe'
  const half = tall ? 5 : 7, length = tall ? 5 : 7
  staddleFrame(p, half, length)
  timberHall(p, half, length, tall)
  threshingFloor(p, half, length, fork)
})
