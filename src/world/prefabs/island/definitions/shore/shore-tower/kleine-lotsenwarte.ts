import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { coastalLookout } from '../../../parts/coastal-lookout'

export default definePrefab({
  lore: { stories: [
    'Die kleinste Lotsenwarte war für einen Mann bemessen. Als nachts zwei Signale zugleich kamen, stand die zweite Lotsin auf der Schwelle. Der neue Anbau heißt bis heute ihr halber Schritt.',
  ] },
  id: 'shore-tower-5', name: 'Kleine Lotsenwarte', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 3, length: 4, height: 8, groundProbeReach: 6, maxGroundRelief: 5,
    faceWater: 'coast', waterBody: 'ocean', requiresAccess: true }, trimOffset: 4,
}, p => {
  const deck = p.appearance('Wartendeck', ['Offener Seebalkon', 'Gläserner Windschutz', 'Gedeckte Warte'])
  const height = p.appearance('Deckhöhe', [4, 5])
  const weathered = p.appearance('Erhaltung', ['Gepflegt', 'Salzgezeichnet']) === 'Salzgezeichnet'
  p.place(coastalLookout, [0, 0, 0], {
    w: 3, l: 4, floors: 1, storey: height, crown: deck === 'Offener Seebalkon' ? 'Offen'
      : deck === 'Gläserner Windschutz' ? 'Gläsern' : 'Gedeckt',
    overhang: 0, weathered, beacon: Block.SeaBeacon,
    loot: [{ id: Block.RopeCoil, count: 1 }, { id: Block.CopperLantern, count: 1 + Math.floor(p.roll(56) * 2) }],
  })
})
