import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { roostCrown } from '../../parts/griffin-roost/crown'
import { keeperYard } from '../../parts/griffin-roost/shed'
import { windingStair } from '../../parts/griffin-roost/spiral'
import { ROOST, roostDrum, roostTurrets, type Masonry } from '../../parts/griffin-roost/tower'

const cloths = { Leinen: Block.CanvasLinen, Ocker: Block.CanvasOchre, Brokat: Block.RoyalBrocade } as const

export default definePrefab({
  id: 'expedition-griffin-roost', name: 'Greifenhorst am Klippenwind', family: 'griffin-roost', site: 'field',
  landmark: true, residents: ['warden'], trimOffset: 3,
  profile: { width: 10, length: 9, height: 24, groundProbeReach: 12, maxGroundRelief: 6, requiresAccess: true },
  lore: { stories: [
    'Der erste Horstmeister fing keinen Greifen. Er baute ihm einen Turm, der wärmer war als die Klippe, und wartete drei Winter. Im vierten Frühjahr lag ein Ei im Stroh. Seitdem darf niemand die Nischen in der Turmwand verschließen.',
    'Wer vom Landesteg aufbrechen will, wirft eine Handvoll Hafer in den Wind. Trägt der Wind ihn zum Meer, wartet man. Trägt er ihn landeinwärts, ruft man den Greifen.',
    'Unten im Schuppen liegt das Flugbuch. Darin stehen keine Namen, nur Gewichte. Ein Greif trägt jeden, sagt die Horstmeisterin, aber nicht jeden Rucksack.',
  ] },
}, p => {
  const brick = p.appearance('Mauerwerk', ['Lehmziegel', 'Bruchstein']) === 'Lehmziegel'
  const masonry: Masonry = brick
    ? { body: Block.AmberClay, band: Block.Limewash, footing: Block.SandstoneAshlar }
    : { body: p.palette.stone, band: Block.Limewash, footing: Block.CutStone }
  const cloth = cloths[p.appearance('Banner', ['Leinen', 'Ocker', 'Brokat'])]
  type Side = 'Links' | 'Rechts' | 'Hinten'
  const perches = p.appearance<readonly Side[]>('Sitzstangen', [['Links', 'Rechts'], ['Hinten'], ['Links', 'Rechts', 'Hinten']])
  p.describe('Sitzstangen', perches.join(', '))
  roostDrum(p, masonry)
  roostCrown(p, { masonry, cloth, perches })
  windingStair(p, { top: ROOST.platform, landing: p.palette.wood, newel: masonry.body })
  roostTurrets(p, masonry)
  keeperYard(p, masonry)
})
