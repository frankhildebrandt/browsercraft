import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Der Fähranleger sank so langsam, dass der Fährmann jeden Sommer nur eine Stufe höher festmachte. Am Ende band er sein Boot am Dachfirst fest und holte die alten Fahrgäste noch einmal ab.',
  ] },
  id: 'drowned-berth-3', name: 'Versunkener Fähranleger', family: 'drowned-berth', site: 'reef',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 5, maxGroundRelief: 8 }, trimOffset: 2,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.ShipBell)
  const tiers = p.appearance('Trossenstufen', [2, 3, 4])
  for (let i = 0; i < tiers; i++) {
    for (let x = 2; x <= 5; x++) p.post(x * side, i, 1 - i, p.palette.wood)
    p.cell(2 * side, i + 1, 1 - i, Block.BuoyCleat + p.rotation)
  }
  p.post(-side * 3, 4, 0, beam)
  p.box(-side * 3, 4, 0, -side * 2, 4, 0, beam)
  p.cell(-side * 2, 3, 0, Block.ShipBell)
  p.post(-side * 3, 2, 3, beam)
  p.box(-3 * side, 2, 0, -3 * side, 2, 3, p.palette.wood)
})
