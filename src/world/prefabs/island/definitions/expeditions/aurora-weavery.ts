import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { landwardSteps } from '../../parts/signal-station/quarters'
import { weaversHall, weavingRoom } from '../../parts/aurora-weavery/hall'
import { dyeBay } from '../../parts/aurora-weavery/dye-bay'
import { signalLoom } from '../../parts/aurora-weavery/signal-loom'

export default definePrefab({
  id: 'winterlande-aurora-weavery', name: 'Polarlicht-Weberei', site: 'field', family: 'weavery',
  profile: { width: 8, length: 5, height: 20, groundProbeReach: 12, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 2, landmark: true, infill: true, residents: ['villager'],
  lore: { stories: [
    'Als der Schneesturm die Wegstangen verschluckte, trennte Enna den hellen Saum vom Tuch ihrer Mutter. An jede Stange knüpfte sie einen Streifen. Bei Tagesanbruch hing am letzten ein fremder Handschuh. Jemand hatte den Weg gefunden.',
    'Das erste Leitband hatte einen Webfehler. In jeder siebten Raute fehlte ein Faden. Enna hätte ihn ausbessern können. Sie ließ ihn stehen, damit ihr Bruder im Schnee den Heimweg von der Strecke zum Hafen unterscheiden konnte.',
  ] },
}, p => {
  const width = (p.appearance('Spannweite', [17, 21, 25]) - 1) / 2
  const length = p.length
  const high = p.appearance('Hohe Nadel', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const ends = p.appearance('Lose Enden', [2, 3])
  p.foundation(width, length, Block.RimeShale)
  p.place(weaversHall, [0, 0, 0], { width, length })
  p.place(dyeBay, [-high * (width - 3), 0, length], undefined)
  p.place(weavingRoom, [0, 0, 0], { width, length })
  p.place(signalLoom, [0, 0, 0], { span: width - 1, high, height: p.height, ends })
  p.place(landwardSteps, [0, 0, length + 2], { run: 0 })
})
