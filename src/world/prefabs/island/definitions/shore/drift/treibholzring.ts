import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beachFind } from '../../../parts/beach-find'

export default definePrefab({
  lore: { stories: [
    'Im Treibholzring entzündeten Reisende das erste gemeinsame Abendfeuer. Am Morgen ließen sie den Ring ganz. Erst die nächste Flut durfte den Platz wieder aufräumen.',
  ] },
  id: 'drift-8', name: 'Treibholzring', family: 'drift', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 5,
    maxGroundRelief: 5, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 7,
}, p => {
  const { side, timber } = beachFind(p)
  const radius = p.appearance('Feuerkreis', [3, 4, 5])
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (z <= 0 && Math.abs(x) <= 1) continue
    if (Math.round(Math.hypot(x, z)) !== radius) continue
    p.post(x, 0, z, Block.FjordShingle)
    p.cell(x, 1, z, Math.abs(x) === radius ? timber : Block.Driftwood)
  }
  p.post(0, 0, 1, Block.FjordShingle)
  p.cell(0, 1, 1, Block.Campfire)
  p.post(-side * 2, 0, 0, Block.DuneSand)
  p.cell(-side * 2, 1, 0, Block.WickerStool)
  p.treasure(side, 1, -1, [{ id: Block.Campfire, count: 1 }, { id: Block.Driftwood, count: 2 }])
})
