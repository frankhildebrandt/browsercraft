import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { cloisterApproach, cloisterHall } from '../../../parts/cloister/hall'
import { rockCloister } from '../../../parts/cloister/rock-cells'

export default definePrefab({
  lore: { stories: [
    'Im Kloster blieb eine Felskammer selbst bei Hunger leer. Der Abt hatte versprochen, dass jeder Verirrte ein Bett finden würde. Den ersten Gast kannte er gut. Es war sein lange verschollener Bruder.',
  ] },
  id: 'landmark-hangkloster', name: 'Hangkloster mit Felskammern', site: 'mountain',
  family: 'mountain-landmark', landmark: true, trimOffset: 0,
  profile: { width: 8, length: 8, height: 8, groundProbeReach: 12 } }, p => {
  const depth = p.appearance('Felskammern-Tiefe', [4, 5, 6])
  const rooms = p.appearance('Felskammern', [2, 3, 4])
  const stair = p.appearance('Treppenachse', [-5, 5])
  const age = p.appearance('Baualter', ['Jüngere Stiftung', 'Alter Pilgerort'])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Verwittert', 'Aufgebrochen'])
  const panes = age === 'Jüngere Stiftung' ? [Block.TealAbbeyWindow, Block.AmberAbbeyWindow, Block.TealAbbeyWindow] as const
    : [Block.AmberAbbeyWindow, Block.VioletAbbeyWindow, Block.AmberAbbeyWindow] as const
  cloisterHall(p, { panes, worn: condition !== 'Gepflegt', breach: condition === 'Aufgebrochen' })
  rockCloister(p, { depth, rooms, stair })
  cloisterApproach(p)
})
