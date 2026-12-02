import { definePrefab } from '../../prefab-design'
import { kelpBed } from '../../parts/ray-house/kelp-bed'
import { signalDeck } from '../../parts/ray-house/signal-deck'
import { mantaMantle } from '../../parts/ray-house/mantle'
import { boardingPier, watchRoom } from '../../parts/ray-house/watch-room'
import { lanternFloat, tideGallery } from '../../parts/ray-house/gallery'

export default definePrefab({
  id: 'kelp-ray-house', name: 'Rochenhaus am offenen Knoten', family: 'ray-house', site: 'shallows',
  landmark: true, infill: 'afterTrails', fixedSite: true, residents: ['harbormaster'], trimOffset: 0,
  profile: { width: 21, length: 14, height: 15, groundProbeReach: 15,
    faceWater: true, waterBody: 'ocean', minimumWaterDepth: 7 },
  lore: { stories: [
    'Mira brachte den aufgeschnittenen Kranz ins Rochenhaus. Über der Anlegestelle hängt sein Abbild in Kupfer. Die Lücke blieb. Bei Schichtwechsel fasst ein Kind von jeder Seite hinein, und so fühlen beide an der Leine, dass jemand am anderen Ende ist.',
    'Dreh unten am Glas die Rettungshaspel. Draußen steigt die rote Marke. Geh hinauf und durch die kleine Tür zum Bug. Zieh an der Klampe auf der Boje. Siehst du das Bakenfeuer, liegt dein Rettungstau im Fach am Fuß der Galerietreppe. Ein letzter Dreh holt die Marke wieder ein.',
  ] },
}, p => {
  const span = p.appearance('Spannweite', [33, 45])
  const lifted = p.appearance('Flossenschwung', ['Gleitflug', 'Wendeschlag']) === 'Wendeschlag'
  const bays = p.appearance('Fensterbuchten', [3, 5])
  boardingPier(p)
  watchRoom(p)
  tideGallery(p, bays)
  mantaMantle(p, (span - 1) / 2, lifted)
  lanternFloat(p)
  signalDeck(p, 2 * bays)
  kelpBed(p)
})
