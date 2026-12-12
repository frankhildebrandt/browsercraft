import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { goatCourt, plinth } from '../../parts/corbel-tower-house/court'
import { bakery, corbelStairs, livingWing } from '../../parts/corbel-tower-house/house'
import type { Finish } from '../../parts/corbel-tower-house/plan'
import { cornerTower } from '../../parts/corbel-tower-house/tower'

export default definePrefab({
  id: 'expedition-corbel-tower-house', name: 'Kragsteinhaus am halben Pass', family: 'corbel-tower-house', site: 'field',
  landmark: true, residents: ['baker', 'warden'], trimOffset: 2,
  profile: { width: 11, length: 13, height: 29, groundProbeReach: 12, maxGroundRelief: 5, requiresAccess: true },
  lore: { stories: [
    'Holz, das eine Decke trägt, wächst hier nicht. Wir schieben die Steine Lage um Lage vor, bis ein einziger Balken die Lücke schließt. Länger als drei Schritte darf er nicht sein, sonst bricht er unter sich selbst.',
    'Die Stufen stecken nur mit einem Ende in der Wand. Neue Treiber gehen die ersten Tage dicht an der Mauer. Die Ziegen nehmen die Treppe im Lauf.',
    'Die Tür ist eine Platte Basalt auf zwei Zapfen. Beim Einhängen sprang sie quer durch. Sie schließt trotzdem, und im Winter zieht es durch den Sprung gerade so viel, dass der Ofen gut brennt.',
  ] },
}, p => {
  const finish: Finish = {
    wash: p.appearance('Kalkung', ['Weiß', 'Ocker']) === 'Weiß' ? Block.Limewash : Block.SandstoneAshlar,
    drawing: p.appearance<Finish['drawing']>('Fugen', ['Geschossbänder', 'Eckquader']),
    storeys: p.appearance('Turmgeschosse', [4, 5]),
    sail: p.appearance('Sonnensegel', ['Ocker', 'Leinen']) === 'Ocker' ? Block.OchreAwning : Block.LinenAwning,
  }
  plinth(p)
  livingWing(p, finish)
  bakery(p, finish)
  cornerTower(p, finish)
  corbelStairs(p, finish)
  goatCourt(p, finish)
})
