import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import type { Bracing } from '../../parts/kettle-inn/frame'
import { stableGallery } from '../../parts/kettle-inn/gallery'
import { innHouse } from '../../parts/kettle-inn/house'
import { coachingYard } from '../../parts/kettle-inn/yard'

const infills = { Kalkputz: Block.Limewash, Stuckputz: Block.PlasterMolding, Lehmputz: Block.AmberClay } as const

export default definePrefab({
  id: 'expedition-kettle-inn', name: 'Gasthof zum Kupferkessel', family: 'kettle-inn', site: 'field',
  landmark: true, residents: ['innkeeper', 'villager'], trimOffset: 2,
  profile: { width: 12, length: 9, height: 18, groundProbeReach: 15, maxGroundRelief: 6, requiresAccess: true },
  lore: { stories: [
    'Die erste Wirtin besaß nur einen Kupferkessel und eine Bank. Wer bei ihr übernachten wollte, brachte ein Brett mit. Aus den Brettern wurden mit den Jahren die Galerie, der Stall und das zweite Bett.',
    'Fuhrleute erkennen den Gasthof am Kesselschild, lange bevor sie das Dach sehen. Wenn die Laterne darunter brennt, ist noch Suppe da. Ist sie aus, schläft man im Heu und bezahlt am Morgen mit Holz für den Herd.',
    'In der Kammer über der Gaststube steht eine Truhe, die keinem Gast gehört. Die Wirtsleute legen hinein, was Reisende vergessen. Wer seine Sache wiederfindet, lässt dafür etwas anderes zurück.',
  ] },
}, p => {
  const infill = p.appearance('Gefach', ['Kalkputz', 'Stuckputz', 'Lehmputz'])
  const bracing = p.appearance<Bracing>('Fachwerk', ['Streben', 'Brustriegel', 'Fußstreben'])
  const timber = p.appearance('Balkenfarbe', ['Teerbraun', 'Ochsenblut']) === 'Teerbraun' ? Block.TarredTimber : Block.OxbloodPanel
  const roof = p.appearance('Dachdeckung', ['Ziegel', 'Schiefer'])
  const well = p.appearance('Brunnen', ['Westhof', 'Osthof']) === 'Westhof' ? -1 : 1
  const frame = { infill: infills[infill], timber, bracing }
  innHouse(p, { frame, roof })
  stableGallery(p, { frame, roof })
  coachingYard(p, { well })
})
