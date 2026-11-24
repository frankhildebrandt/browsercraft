import { domeCrankId, domeShutters, observatoryEaves, type DomeRadius } from '../../../../../blocks/families/dome-crank'
import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { domeRoof } from '../dome-roof'

type OpeningBearing = 0 | 1 | 3
interface Rotunda {
  radius: DomeRadius
  opening: OpeningBearing
  wall: number
  roof: number
  pane: number
  weathered: (x: number, z: number) => boolean
}

function telescope(p: PrefabBuilder, { glass }: { glass: number }) {
  p.cell(0, 1, -2, Block.GraniteColumn)
  p.cell(0, 2, -2, Block.CopperPanel)
  p.box(0, 3, -2, 0, 3, 0, Block.TelescopeTube + p.rotation % 2)
  p.cell(0, 3, 1, glass + p.rotation % 2)
}

/** Build the raised instrument room and match the shutters to the rotating dome grid. */
export function observationRotunda(p: PrefabBuilder, { radius, opening, wall, roof, pane, weathered }: Rotunda) {
  const outer = radius ** 2, inside = (radius - 1) ** 2
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    const sq = x * x + z * z
    if (sq > outer) continue
    p.box(x, -2, z, x, 0, z, sq <= inside ? Block.BlueSlate : wall)
    if (sq <= inside) continue
    p.box(x, 1, z, x, 3, z, wall)
    p.cell(x, 1, z, Block.SlateAshlar)
  }
  for (const side of [-1, 1]) {
    p.cell(side * radius, 2, 0, pane + (p.rotation + 1) % 2)
    p.cell(side * 2, 2, radius - 1, pane + p.rotation % 2)
    p.cell(side * (radius - 2), 1, 1, Block.BlueCeramic)
    p.lantern(side * (radius - 2), 2, 1)
    p.cell(side * 2, 0, 1, Block.CompassMosaic)
  }
  p.cell(0, 2, -radius, pane + p.rotation % 2)
  p.box(-1, 1, radius - 2, 1, 3, radius, Block.Air)
  p.box(-2, 0, radius - 2, 2, 0, radius + 1, Block.SlateAshlar)
  p.cell(0, 3, radius, Block.CarvedKeystone)
  p.place(domeRoof, [0, observatoryEaves, 0], { radius, rise: radius - 1, surface: roof, rib: Block.SlateMosaic,
    weathering: { block: Block.OxidizedCopper, sample: weathered } })
  for (const [x, y, z] of domeShutters(radius, opening)) p.cell(x, y, z, Block.TinPlate)
  p.place(telescope, [-1, 0, -1], { glass: pane }, opening)
  p.cell(0, 1, 0, domeCrankId(radius, (p.rotation + opening) % 4))
  p.cell(-2, 1, -2, Block.ChartPlinth)
  p.treasure(2, 1, -2, [{ id: Item.SilverIngot, count: 3 }, { id: Block.CompassMosaic, count: 2 }, { id: pane, count: 2 }])
}
