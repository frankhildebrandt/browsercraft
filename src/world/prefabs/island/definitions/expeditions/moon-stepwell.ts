import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { parapet, pavilion, wellCourt } from '../../parts/moon-stepwell/court'
import { steppedPit, type WellStone } from '../../parts/moon-stepwell/pit'

const stones = {
  Sandstein: { body: Block.SandstoneAshlar, stair: Block.SandstoneAshlarStairs, trim: Block.QuartzPillar, relief: Block.SandstoneCarving },
  Mondmarmor: { body: Block.MarbleTiles, stair: Block.MarbleStairs, trim: Block.SlateMosaic, relief: Block.SilverRelief },
  Schiefer: { body: Block.SlateAshlar, stair: Block.SlateAshlarStairs, trim: Block.MarbleFrieze, relief: Block.SilverRelief },
} as const satisfies Record<string, WellStone>

export default definePrefab({
  id: 'expedition-moon-stepwell', name: 'Mondbrunnen der Silbertreppen', family: 'moon-stepwell', site: 'field',
  landmark: true, residents: ['stargazer', 'villager'], trimOffset: 4,
  profile: { width: 15, length: 16, height: 13, groundProbeReach: 14, maxGroundRelief: 5, requiresAccess: true },
  lore: { stories: [
    'Der Brunnen wurde gegraben, als die Seen einen Sommer lang verschwanden. Man grub so tief, bis das Wasser den Mond wieder spiegelte, und hörte dort auf. Darum, sagen die Brunnenhüter, liegt das Becken genau so tief und keinen Spann tiefer.',
    'Wer die Treppen hinabsteigt, nimmt nie zweimal denselben Weg. Die Läufe wechseln von Stufe zu Stufe die Seite. Kinder wetten, wer den kürzesten findet. Es gibt keinen kürzesten.',
    'In mondhellen Nächten sitzt die Sternkundige im Pavillon und zählt, wie viele Sterne im Becken schwimmen. Fehlt einer, schreibt sie es auf. Bisher fehlte noch nie derselbe.',
  ] },
}, p => {
  const stone = stones[p.appearance('Stein', ['Sandstein', 'Mondmarmor', 'Schiefer'])]
  wellCourt(p, stone)
  steppedPit(p, stone)
  parapet(p, stone)
  pavilion(p, stone)
})
