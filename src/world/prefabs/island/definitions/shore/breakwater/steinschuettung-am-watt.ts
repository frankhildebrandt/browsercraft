import { Block } from '../../../../../block-ids'
import { WATERLINE } from '../../../../../ocean'
import { joinLanding, landwardJoin, tidalFrontage } from '../../../parts/stone-landing'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Kinder trugen beim Bau die kleinen Steine, die Erwachsene liegen ließen. Als die erste Welle kam, hielten gerade diese Steine die großen an ihrem Platz.',
  ] },
  id: 'breakwater-1', name: 'Steinschüttung am Watt', family: 'breakwater', site: 'shore',
  profile: { width: 5, length: 3, height: 3, groundProbeReach: 6, maxGroundRelief: 12,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 0,
}, p => {
  const water = tidalFrontage(p, 0)
  if (water === undefined) return
  const sea = WATERLINE - p.y
  const join = landwardJoin(p, 0, water + 1, sea + 1)
  if (!join) return
  const width = (p.appearance('Spannweite', [9, 11, 13]) - 1) / 2
  const form = p.appearance('Wallverlauf', ['Gerade Bank', 'Seewärts gebogen', 'Zwei Köpfe'])
  const weathered = p.appearance('Erhaltungszustand', ['Nachgeschüttet', 'Moosig']) === 'Moosig'
  const crest = weathered ? Block.MossCobble : p.palette.stone
  p.describe('Wasserzugang', water)
  for (let x = -width; x <= width; x++) {
    const end = Math.abs(x) / width
    const bend = form === 'Seewärts gebogen' ? Math.round(2 * end * end) : 0
    const coast = tidalFrontage(p, x) ?? water
    const z = Math.max(water - 2, Math.min(water + 2, coast)) + bend + 1
    for (let dz = -1; dz <= 3; dz++) {
      const cap = dz === 0 || dz === 1
      const head = form === 'Zwei Köpfe' && end >= .75
      const lowerToe = dz === 3 && (end === 1 || p.roll(31, x) < .22)
      const y = sea + Number(cap) + Number(head && dz === 0) - Number(lowerToe)
      if (p.ground(x, z + dz) >= y) continue
      const stone = cap && p.roll(19, x, dz) < .55 ? crest : Block.FjordShingle
      p.post(x, y, z + dz, stone)
    }
  }
  joinLanding(p, 0, water + 1, sea + 1, join, Block.StoneStairs, crest)
})
