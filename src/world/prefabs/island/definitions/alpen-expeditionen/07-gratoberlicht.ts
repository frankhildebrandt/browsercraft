import { definePrefab } from '../../prefab-design'
import { foldedShell } from '../../parts/gratoberlicht/shell'
import { cascadeRooms } from '../../parts/gratoberlicht/rooms'

export default definePrefab({
  id: 'alpen-gratoberlicht', name: 'Oberlicht vom Gletschergrat', family: 'gletscherherberge', site: 'mountain',
  profile: { width: 8, length: 10, height: 18, groundProbeReach: 14, minimumDryRise: 54, maxGroundRelief: 8, requiresAccess: true },
  trimOffset: 2, landmark: true, infill: 'afterTrails', residents: ['villager'],
  lore: { stories: [
    'Runa kam mit vereisten Wimpern am Grat an. Die Glocke über ihrer Koje hatte den ganzen Abend am Eiszapfen festgesessen. Am nächsten Morgen zog sie ein Ofenrohr vom Trockenraum bis unter den Klöppel.',
    'Häng den nassen Gurt an das Netz, dann folge dem hellen Band die Treppen hinauf. Zieh am kupfernen Griff unter der Glocke. Sobald das Eis abfällt, schlag sie an. Unten zählt jemand die Heimkehrer.',
  ] },
}, p => {
  const twin = p.appearance('Lichtgrat', ['Einzelklinge', 'Doppelfalte']) === 'Doppelfalte'
  foldedShell(p, twin)
  cascadeRooms(p)
})
