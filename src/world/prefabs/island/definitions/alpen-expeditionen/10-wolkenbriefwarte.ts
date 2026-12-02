import { definePrefab } from '../../prefab-design'
import { observatoryRoof } from '../../parts/wolkenbrief/cupola'
import { terraces } from '../../parts/wolkenbrief/terraces'
import { weatherRoom, innerStair } from '../../parts/wolkenbrief/weather-room'

export default definePrefab({
  id: 'alpen-wolkenbriefwarte', name: 'Wolkenbriefwarte', family: 'wolkenbriefwarte', site: 'mountain',
  landmark: true, infill: 'afterTrails', trimOffset: 0, residents: ['stargazer'],
  profile: { width: 12, length: 10, height: 20, groundProbeReach: 12, maxGroundRelief: 17,
    minimumDryRise: 44, requiresAccess: true, faceUphill: true },
  lore: { stories: [
    'Als der Pass im ersten Nebel verschwand, wartete die Postfrau unten drei Tage lang auf die Gipfelglocke. Oben hatte man längst geläutet. Seitdem trägt der Bote ein versiegeltes Blatt. Wer die Wolken nicht sehen kann, soll wenigstens ihren Brief lesen können.',
    'Drück unten auf der schmalen Terrasse die Schalenwaage und oben neben der Kuppel den blauen Wolkenspiegel. Jede Nadel hält ihren eigenen Augenblick fest. Mit beiden Messblättern druckt die Presse hinten in der Wetterstube den Brief für den Pass.',
  ] },
}, p => {
  const twin = p.appearance('Dachform', ['Hohe Meridiankuppel', 'Doppelhaube mit Windtürmchen']) === 'Doppelhaube mit Windtürmchen'
  weatherRoom(p)
  terraces(p)
  observatoryRoof(p, twin)
  innerStair(p)
})
