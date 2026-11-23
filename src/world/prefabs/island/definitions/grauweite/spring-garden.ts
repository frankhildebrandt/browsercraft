import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'

export default definePrefab({ id: 'grauweite-quellgarten', name: 'Quellgarten', site: 'shore',
  family: 'steppe-oasis', landmark: true, profile: { width: 5, length: 4, height: 5, groundProbeReach: 7,
    maxGroundRelief: 8, waterBody: 'freshwater' }, trimOffset: 1 }, p => {
  const roof = p.appearance('Schattendach', ['Lamellen', 'Windtuch'])
  const beds = p.appearance('Beete', [2, 3])
  p.foundation(5, 5, Block.WindAshlar, -1)
  p.box(-5, 0, -5, 5, 0, 5, Block.WindAshlar)
  p.box(-1, 0, -5, 1, 0, 5, Block.BasinMosaic)
  for (const z of [-5, 5]) p.place(entranceSteps, z > 0 ? [-1, 0, z] : [0, 0, z], { width: 2 }, z > 0 ? 0 : 2)
  for (const x of [-4, 4]) {
    for (let i = 0; i < beds; i++) {
      const z = -2 + i * 2
      p.box(x - 1, 0, z, x + 1, 0, z, Block.SpringLoam)
      p.cell(x, 1, z, i % 2 ? Block.ThornPearBush : Block.BogFern)
    }
    for (const z of [-4, 4]) {
      p.box(x, 1, z, x, 4, z, Block.AcaciaLog)
      p.cell(x, 5, z, Block.WaveCarving)
      p.cell(x - Math.sign(x), 1, z, Block.SaltLantern)
    }
  }
  if (roof === 'Lamellen') {
    for (const x of [-4, 4]) p.box(x, 4, -4, x, 4, 4, Block.AcaciaBoards)
    for (const z of [-4, -1, 2, 4]) p.box(-4, 4, z, 4, 4, z, Block.AcaciaBoards)
  } else {
    p.box(-4, 4, -4, 4, 4, 4, Block.WindCloth)
  }
  p.cell(2, 1, -3, Block.CeramicJug)
})
