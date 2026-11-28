import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { cryptChamber, cryptGallery } from '../../parts/crypt/chambers'
import { cryptDescent } from '../../parts/crypt/descent'

export default definePrefab({
  lore: { stories: [
    'Beim Sinken der Gruft rettete die Totengräberin die Namensplatten zuerst. Ihre eigene Truhe ließ sie unten. Im Dorf bekam sie in jeder Küche eine Schublade.',
  ] },
  id: 'nebelkrone-crypt', name: 'Versunkene Gruft', site: 'field', family: 'necropolis-crypt', landmark: true,
  profile: { width: 7, length: 10, height: 12, groundProbeReach: 14, minimumDryRise: 12, requiresAccess: true }, trimOffset: 3,
}, p => {
  const depth = p.appearance('Treppenabstieg', [7, 9])
  const annex = p.appearance('Seitenkammern', ['Keine', 'Linke Kapelle', 'Rechte Kapelle', 'Zwei Kapellen'])
  const glazing = p.appearance('Glasfarbe', ['Bernstein', 'Violett', 'Türkis'])
  const worn = p.appearance('Erhaltung', ['Unversehrt', 'Verwittert']) === 'Verwittert'
  const height = p.appearance('Gewölbehöhe', [4, 5, 6])
  const sides = annex === 'Keine' ? [] : annex === 'Zwei Kapellen' ? [-1, 1] : [annex === 'Linke Kapelle' ? -1 : 1]
  const pane = glazing === 'Bernstein' ? Block.AmberAbbeyWindow : glazing === 'Violett' ? Block.VioletAbbeyWindow : Block.TealAbbeyWindow
  const { width: w, length: l } = p
  const floor = -depth - 1, landing = l - depth - 3
  const end = -l + 1
  p.describe('Räume', 2 + sides.length)
  p.box(-w, floor, -l, w, -1, landing, Block.CryptMasonry)
  p.place(cryptGallery, [0, floor, end], { length: landing - end, height, worn, pane })
  for (const side of sides) {
    const loot = side < 0 ? { id: Item.Glass, count: 2 + Math.floor(p.roll(180) * 3) }
      : { id: Item.SilverIngot, count: 1 + Math.floor(p.roll(181) * 2) }
    p.place(cryptChamber, [side * 4, floor, end + 2],
      { reach: w - 4, pane, archive: side < 0, loot }, side < 0 ? 1 : 3)
  }
  cryptDescent(p, { length: l, depth, worn })
})
