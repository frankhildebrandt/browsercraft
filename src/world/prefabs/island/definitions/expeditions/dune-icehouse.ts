import { definePrefab } from '../../prefab-design'
import { sandstoneApproach } from '../../parts/entrance-steps'
import { iceCellar } from '../../parts/dune-icehouse/cellar'
import { icePortal, iceVault } from '../../parts/dune-icehouse/vault'
import { freezingYard } from '../../parts/dune-icehouse/yard'

export default definePrefab({
  id: 'dune-icehouse', name: 'Eishaus der vier Krüge', family: 'icehouse', site: 'field', landmark: true,
  residents: ['innkeeper'], trimOffset: 0,
  profile: { width: 9, length: 13, height: 25, groundProbeReach: 15, requiresAccess: true, maxGroundRelief: 6 },
  lore: { stories: [
    'Als der Brunnen versandete, brachte jede der vier Schwestern nachts einen Krug Wasser. Das erste Eis reichte gerade für den fiebernden Eseltreiber. Noch heute fasst die Linse erst Licht, wenn alle vier Formen gefüllt sind.',
    'Die Kinder legten sich früher in den Schatten der langen Mauer und lauschten. Wenn unten das Eis knackte, rannten sie mit den gepolsterten Körben zu den Karawanen.',
  ] },
}, p => {
  const radius = p.width - 2
  const door = radius - 3
  const rise = p.appearance('Kuppelprofil', ['Flach gewölbt', 'Spitz gewölbt']) === 'Spitz gewölbt' ? 12 : 8
  const basins = p.appearance('Gefrierbecken', [2, 3, 4])
  const side = p.appearance('Schattenmauer', ['Links vom Eingang', 'Rechts vom Eingang']) === 'Links vom Eingang' ? -1 : 1
  const front = door + 2 + basins * 3
  p.place(iceVault, [0, 0, -4], { radius, rise })
  p.place(icePortal, [0, 0, door], undefined)
  iceCellar(p, { door })
  freezingYard(p, { side, basins, door, front })
  sandstoneApproach(p, front)
})
