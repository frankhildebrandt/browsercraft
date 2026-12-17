import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beachFind } from '../../../parts/beach-find'

export default definePrefab({
  lore: { stories: [
    'Das Treibholz lag wie ein offener Fächer am Strand. Die Lotsin las an seinem Winkel ab, wo der Außenstrom umgeschlagen war. Schon am selben Tag änderte sie ihre Einfahrt.',
  ] },
  id: 'drift-1', name: 'Treibholzfächer', family: 'drift', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 5,
    maxGroundRelief: 5, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 0,
}, p => {
  const { side, timber } = beachFind(p)
  const span = p.appearance('Fächerbreite', [3, 4, 5])
  for (let x = -span; x <= span; x++) {
    const z = 1 + Math.round(2 * Math.abs(x) / span)
    p.post(x, 0, z, timber)
    if (x % 2 === 0) p.box(x, 0, z, x, 0, z + 2, Block.Driftwood)
    if (x % 2 !== 0) p.cell(x, 1, z, Block.Eelgrass)
  }
  p.cell(0, 1, 1, Block.RopeCoil)
  p.treasure(side, 1, -1, [{ id: Block.Driftwood, count: span }, { id: Block.PearlShell, count: 1 }])
})
