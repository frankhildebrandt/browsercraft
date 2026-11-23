import { Block } from '../../../../block-ids'
import { entranceSteps } from '../../parts/entrance-steps'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'fjord-boatstead', name: 'Teerholzwerft', site: 'shore', family: 'fjord-yard', landmark: true,
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 8 }, trimOffset: 0 }, p => {
  const canopy = p.appearance('Schuppendach', ['Schiefer', 'Lärchenholz'])
  const roof = canopy === 'Schiefer' ? Block.SlateRoof : Block.LarchRoof
  const { width: w, length: l } = p
  p.foundation(w, l, Block.FjordStonework)
  p.box(-w + 1, 0, -l + 1, w - 1, 0, l, Block.TarredTimber)
  for (const side of [-1, 1]) {
    const x = side * (w - 1)
    for (const z of [-l, -1, l]) p.post(x, 3, z, Block.LarchLog)
    p.box(x, 1, -l, x, 2, l - 2, Block.TarredTimber)
    p.box(x, 3, -l, x, 3, l, Block.KnotworkStone)
    p.cell(x - side, 1, -l + 2, Block.FreightCrate)
    p.cell(x - side, 1, l - 1, Block.RopeCoil)
    p.cell(x, 1, l, Block.FjordBeacon)
  }
  for (let x = -w; x <= w; x++) {
    const rise = Math.floor((w - Math.abs(x)) / 2)
    p.box(x, 4 + rise, -l, x, 4 + rise, l - 3, x === 0 ? Block.TarredTimber : roof + (p.rotation + (x < 0 ? 3 : 1)) % 4)
    p.box(x, 3, -l, x, 3 + rise, -l, Block.TarredTimber)
    p.box(x, 3 + rise, l - 3, x, 3 + rise, l - 3, Block.LarchLog)
  }
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
