import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { canopyPanel, lodgeSkins, roofRadius } from '../totem-city/canopy'

export { lodgeSkins } from '../totem-city/canopy'
type Footprint = { radius: number; ridge: number }
type Skin = keyof typeof lodgeSkins

/** Visit the bevelled footprint, including its elongated central ridge. */
function footprint({ radius, ridge }: Footprint, visit: (x: number, z: number, ring: number, end: number) => void) {
  for (let z = -radius - ridge; z <= radius + ridge; z++) {
    const end = Math.max(0, Math.abs(z) - ridge)
    for (let x = -radius; x <= radius; x++) {
      const ring = roofRadius(Math.abs(x), end, Math.round(radius * .5))
      if (ring <= radius) visit(x, z, ring, end)
    }
  }
}

/** Place the eaves and fringing at local zero; radius includes the two-block overhang. */
export function lodgeRoof(p: PrefabBuilder, { radius, ridge, skin = 'russet', accent = skin, smokeFlap = false }:
  Footprint & { skin?: Skin; accent?: Skin; smokeFlap?: boolean }) {
  footprint({ radius, ridge }, (x, z, ring) => {
    const panels = lodgeSkins[ring % 3 === 1 ? accent : skin]
    canopyPanel(p, x, z, radius, ridge, ring, panels, smokeFlap)
  })
  const peak = 1 + radius
  if (smokeFlap) {
    p.box(0, peak - 1, 0, 0, peak + 4, 0, Block.Air)
    for (const side of [-1, 1]) {
      p.box(side, peak + 1, 0, side, peak + (side > 0 ? 5 : 4), 0, Block.LarchFence)
    }
  } else {
    p.box(0, peak, -ridge, 0, peak + 2, -ridge, Block.LarchFence)
    if (ridge) p.box(0, peak, ridge, 0, peak + 2, ridge, Block.LarchFence)
  }
}

/** Enclose the floor with stretched skins and log ribs, leaving the southern entrance open. */
export function lodgeWalls(p: PrefabBuilder, { radius, ridge, height = 6, skin = 'natural' }:
  Footprint & { height?: number; skin?: Skin }) {
  const wall = radius - 2
  footprint({ radius, ridge }, (x, z, ring, end) => {
    if (ring !== wall || (Math.abs(x) <= 1 && z > 0)) return
    const rib = Math.abs(x) === end || (Math.abs(x) === wall && Math.abs(z) === ridge)
    p.box(x, 0, z, x, height - 1, z, rib ? Block.CedarLog : lodgeSkins[skin].skin)
  })
}

/** Fill the lodge footprint and optionally inlay the perimeter course. */
export function lodgeFloor(p: PrefabBuilder, { radius, ridge, boards = Block.CedarBoards, border = boards }:
  Footprint & { boards?: number; border?: number }) {
  const wall = radius - 2
  footprint({ radius, ridge }, (x, z, ring) => {
    if (ring <= wall) p.cell(x, 0, z, ring === wall ? border : boards)
  })
}
