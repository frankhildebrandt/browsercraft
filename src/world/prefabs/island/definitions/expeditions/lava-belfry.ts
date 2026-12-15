import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { lockChamber } from '../../parts/lava-belfry/chamber'
import { lavaField, streamSteps } from '../../parts/lava-belfry/flow'
import { buriedNave, nicheWall } from '../../parts/lava-belfry/nave'
import type { Helm, Ruin } from '../../parts/lava-belfry/plan'
import { bellTower, towerStump } from '../../parts/lava-belfry/towers'

const plasters = { Kalkweiß: Block.Limewash, Bimsputz: Block.Pumice, Ockerlehm: Block.AmberClay } as const

export default definePrefab({
  id: 'expedition-lava-belfry', name: 'Glockenturm im Lavastrom', family: 'lava-belfry', site: 'field',
  landmark: true, residents: ['warden', 'miner'], trimOffset: 0,
  profile: { width: 16, length: 15, height: 28, groundProbeReach: 17, maxGroundRelief: 6, requiresAccess: true, faceUphill: 'back' },
  lore: { stories: [
    'Der Strom kam langsam. Wir hatten drei Tage, um alles hinauszutragen. Die Tür haben wir abgeschlossen, aus Gewohnheit. Sie liegt jetzt zwei Mannshöhen unter dem Stein, und das Schloss hält noch.',
    'Für die Glocke gab es keinen Eingang mehr. Wir haben sie auf Rundhölzern über den Strom gerollt und durch das Schallfenster in den Turm gehoben. Seitdem steigt auch der Läuter durchs Fenster ein.',
    'Unten klopft die Bergfrau den alten Boden frei, jeden Tag eine Handbreit. Was sie an Schlössern findet, hängt sie ans Brett. Nach den Schlüsseln fragt keiner mehr.',
  ] },
}, p => {
  const ruin: Ruin = {
    plaster: plasters[p.appearance('Putz', ['Kalkweiß', 'Bimsputz', 'Ockerlehm'])],
    helm: p.appearance<Helm>('Turmhelm', ['Ziegelkappe', 'Schieferhelm', 'Offener Glockenstuhl']),
    side: p.appearance('Glockenturm', ['Links', 'Rechts']) === 'Links' ? -1 : 1,
  }
  lavaField(p)
  buriedNave(p, ruin)
  nicheWall(p, ruin)
  bellTower(p, ruin)
  towerStump(p, ruin)
  lockChamber(p, ruin)
  streamSteps(p)
})
