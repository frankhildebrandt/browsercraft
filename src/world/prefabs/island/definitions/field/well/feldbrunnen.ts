import { Block } from '../../../../../block-ids'
import { ellipse } from '../../../ellipse'
import { entranceSteps } from '../../../parts/entrance-steps'
import { roof } from '../../../parts/roof'
import { wellShaft } from '../../../parts/well-shaft'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  id: 'well-1', name: 'Feldbrunnen', family: 'well', site: 'field',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 5, minimumDryRise: 5 }, trimOffset: 0,
}, p => {
  const cover = p.appearance('Überdachung', ['Offener Brunnen', 'Schindeln', 'Ziegel'])
  const width = p.appearance('Schachtweite', [1, 3])
  const depth = p.appearance('Schachttiefe', [3, 4, 5])
  const rounded = p.appearance('Brunnenfassung', ['Eckig', 'Abgerundet']) === 'Abgerundet'
  const weathered = p.appearance('Erhaltungszustand', ['Gepflegt', 'Bemoost']) === 'Bemoost'
  const outer = (width + 1) / 2, column = outer + 1
  const { stone, trim, beam } = p.palette

  ellipse(outer + 2, outer + 2, (x, z) => p.post(x, 0, z, stone))
  p.place(wellShaft, [0, 0, 0], { width, depth, stone, rim: weathered ? Block.MossCobble : trim, rounded })
  for (const side of [-1, 1]) {
    p.cell(side * column, 1, 0, Block.GraniteAshlar)
    p.box(side * column, 2, 0, side * column, 4, 0, beam)
  }
  p.box(-column, 4, 0, column, 4, 0, beam)
  p.cell(0, 4, 0, Block.BrassPanel)
  if (cover !== 'Offener Brunnen') {
    const surface = cover === 'Ziegel' ? Block.ClayRoofTile : Block.LarchBoards
    p.place(roof, [0, 5, 0], { halfWidth: outer, halfLength: 1, slope: .82, surface, gable: beam })
  }
  p.cell(-outer, 1, 1 + outer, Block.CeramicJug)
  p.cell(column, 1, -1, Block.RopeCoil)
  p.lantern(column, 2, 1)
  p.place(entranceSteps, [0, 0, outer + 2], { width: 1 })
})
