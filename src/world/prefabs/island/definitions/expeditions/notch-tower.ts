import { Block } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import { cedar, woodVariant } from '../../../../wood-species'
import { definePrefab } from '../../prefab-design'
import { crown } from '../../parts/notch-tower/crown'
import type { Covering } from '../../parts/notch-tower/covering'
import { furnishTower } from '../../parts/notch-tower/rooms'
import { bandedShaft } from '../../parts/notch-tower/shaft'
import { wallStairs } from '../../parts/notch-tower/stairs'
import { joinersYard } from '../../parts/notch-tower/yard'

const roofs = {
  Schiefer: { shell: Block.SlateMosaic, pitch: Block.SlateRoof, ridge: Block.SlateRidge, hip: Block.SlateHipToe },
  Zedernschindeln: { shell: Block.CedarBoards, pitch: Block.CedarRoof, ridge: Block.CedarRidge, hip: Block.RussetHideToe },
} as const satisfies Record<string, Covering>
const parapets = {
  Zedernkassetten: regionalBlockIds.zedernhochland, Lattengeländer: woodVariant(Block.OakFence, cedar),
} as const

export default definePrefab({
  id: 'expedition-notch-tower', name: 'Kerbturm der Truhenschreinerin', family: 'notch-tower', site: 'mountain',
  landmark: true, residents: ['builder', 'forester'], trimOffset: 0,
  profile: { width: 11, length: 8, height: 28, groundProbeReach: 11, maxGroundRelief: 12, requiresAccess: true },
  lore: { stories: [
    'Im ganzen Turm gibt es keine Fuge mit Mörtel. Eine Lage Zedernbalken, eine Lage Stein, immer im Wechsel. Wenn der Berg wackelt, knarrt der Turm wie eine zu voll gepackte Truhe und steht danach wieder still.',
    'Am Mittelstamm stecken die Späne aller Truhen, die das Hochland verlassen haben. Für jede Heimkehr schneidet die Schreinerin eine zweite Kerbe. Drei Späne haben seit vierzig Jahren nur eine. Herausgenommen hat sie keinen.',
    'In der Darre neben dem Turm trocknen die Bretter für die Deckel. Anfassen soll sie niemand. Die Schreinerin erkennt jeden Daumenabdruck und weiß meistens auch, zu wem er gehört.',
  ] },
}, p => {
  const covering = roofs[p.appearance('Dachdeckung', ['Schiefer', 'Zedernschindeln'])]
  const parapet = parapets[p.appearance('Kronengang', ['Zedernkassetten', 'Lattengeländer'])]
  const side = p.appearance('Bretterdarre', ['Ostseite', 'Westseite']) === 'Ostseite' ? 1 : -1
  joinersYard(p, { side, covering })
  bandedShaft(p)
  crown(p, { covering, parapet })
  furnishTower(p)
  wallStairs(p)
})
