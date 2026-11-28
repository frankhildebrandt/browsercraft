import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { surveyAdit } from '../../parts/quarry/adit'
import { quarryTerraces } from '../../parts/quarry/terraces'

export default definePrefab({
  lore: { stories: [
    'Im Rippenfeld hing ein altes Tragjoch zwischen zwei Knochen. Die erste Expedition hatte hier ihre Lasten abgelegt, um den Kranken eine schattige Bahre zu bauen.',
  ] },
  id: 'rift-fossil-quarry', name: 'Rippenfeld', site: 'field', family: 'rift-quarry', landmark: true,
  profile: { width: 7, length: 10, height: 6, groundProbeReach: 15, minimumDryRise: 9, maxGroundRelief: 8 }, trimOffset: 2 }, p => {
  const depth = p.appearance('Grabungstiefe', [4, 5, 6])
  const axis = p.appearance('Stollenachse', [-2, 0, 2])
  const length = p.appearance('Stollenlänge', [4, 5, 6])
  const ribs = p.appearance('Freigelegte Rippenpaare', [3, 4, 5])
  const strata = p.appearance('Gesteinsschichtung', ['Ascheband', 'Schieferlinse', 'Basaltschicht'])
  const branch = p.appearance('Probennische', ['Westgang', 'Ostgang']) === 'Westgang' ? -1 : 1
  quarryTerraces(p, depth, strata === 'Ascheband' ? 0 : strata === 'Schieferlinse' ? 1 : 2)
  p.place(surveyAdit, [axis, -depth, -p.length + 3], { length, branch, count: 3 + Math.floor(p.roll(173) * 6) })

  for (let i = 0; i < ribs; i++) {
    const z = (i - 2) * 2
    for (const side of [-1, 1]) {
      const height = p.roll(37, side, z) < .65 ? 2 : 1
      p.box(side * 3, -depth, z, side * 3, -depth + height, z, Block.FossilRib)
      p.cell(side * 2, -depth + height + 1, z, Block.FossilRib)
    }
  }
  for (const x of [-3, 3]) {
    p.post(x, 0, p.length, Block.SlagBrick)
    p.cell(x, 1, p.length, Block.SulfurGlass)
    p.cell(x, 0, -p.length + 1, Block.FossilImprint)
  }
  p.post(4, 0, p.length, Block.SlagBrick)
  p.cell(4, 1, p.length, Block.Bench)
  p.post(-4, 0, p.length, Block.SlagBrick)
  p.treasure(-4, 1, p.length, [{ id: Block.FossilRib, count: 1 }, { id: Block.Torch, count: 4 }])
})
