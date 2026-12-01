import { definePrefab } from '../../prefab-design'
import { seedArchive } from '../../parts/seed-vault/archive'
import { poppyStand } from '../../parts/seed-vault/pods'
import { pumiceBank, vaultEntrance } from '../../parts/seed-vault/porch'

export default definePrefab({
  id: 'maras-seed-vault', name: 'Maras Saatkammer unter Bims', family: 'seed-vault', site: 'field',
  landmark: true, infill: 'afterTrails', residents: ['gardener'], trimOffset: 0,
  profile: { width: 15, length: 14, height: 28, groundProbeReach: 16, faceUphill: true, maxGroundRelief: 6, requiresAccess: true },
  lore: { stories: [
    'Als der erste Mohn an der Ziegelei rasselte, trennte Mara ihren Rocksaum auf. Der Stoff war an den Knien längst blank. Unter dem Bims spannten wir ihn als erstes Sieb in den Tisch. Seine rote Naht läuft noch immer bis zum Saatfach.',
    'Dreh die kleine Kapsel am Sortiertisch. Der erste Ausguss zeigt zum Ölkrug. Dreh weiter, bis der Schnabel über der roten Naht steht. Dann kannst du unter den Tisch greifen und dir eine Portion für den Heimweg nehmen.',
  ] },
}, p => {
  const twin = p.appearance('Kapselstand', ['Hoher Zwillingsstand', 'Dreikapselbeet']) === 'Hoher Zwillingsstand'
  pumiceBank(p)
  p.place(seedArchive, [0, -11, 0], !twin)
  vaultEntrance(p)
  poppyStand(p, twin)
})
