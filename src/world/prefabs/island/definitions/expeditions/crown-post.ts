import { POST_LIFT_RISE } from '../../../../../blocks/families/ferry-letter'
import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { dispatchLine } from '../../parts/crown-post/dispatch'
import { sortingLoft } from '../../parts/crown-post/loft'
import { postTree } from '../../parts/crown-post/redwood'
import { postStair } from '../../parts/crown-post/stair'
import { landwardSteps } from '../../parts/signal-station/quarters'

export default definePrefab({
  id: 'mammutwald-crown-post', name: 'Kronenpost am Roten Siegel', family: 'crown-post', site: 'forest',
  landmark: true, infill: true, residents: ['merchant'], trimOffset: 0,
  profile: { width: 12, length: 14, height: 39, groundProbeReach: 15, maxGroundRelief: 6, requiresAccess: true },
  lore: { stories: [
    'Als der Markt unter den liegenden Stamm zog, suchte die Fährfrau ihre Fahrgäste noch am alten Ufer. Jette band ihr letztes Fährlicht an einen Brief und drückte eine Haselnussschale ins rote Wachs. Seitdem erkennt die Fährfrau ihre Post sogar im Dunkeln mit dem Daumen.',
    'Schick den Brief unten am Seil hinauf. Sein Gewicht hebt in der Hochstube den bemalten Laden unter dem Korb. Ein Licht für die letzte Fähre liegt schon darin. Mit dem Korb schickst du die Quittung wieder hinunter.',
  ] },
}, p => {
  const height = p.appearance('Wipfelhöhe', [32, 38])
  const spread = p.appearance('Astausladung', [8, 12])
  const width = p.appearance('Stubenbreite', [11, 15])
  postTree(p, height, spread)
  postStair(p)
  p.place(sortingLoft, [0, POST_LIFT_RISE, 0], (width - 1) / 2)
  dispatchLine(p)
  p.place(landwardSteps, [0, 0, 13], { run: 1, stair: Block.BirchStairs, footing: Block.RedwoodLog })
})
