import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import { CABLEWAY_RETURN_OFFSET } from './rope-loop'
import { CABLEWAY_ROPE_HEIGHT, cablewayYaw, spanPoint, type CablewayRoute } from './route'

export const STATION_RADIUS = 12
export const STATION_LEFT = CABLEWAY_RETURN_OFFSET - 3.1
const platformEdge = 4.65
const rearEdge = -8.35
const rearWall = -7.25
type Ground = (x: number, z: number) => number

const insideDeck = (u: number, v: number) => u >= rearEdge && u <= platformEdge && v >= STATION_LEFT && v <= platformEdge
const insideBay = (u: number, v: number) => u > rearWall && u < 8 && v > CABLEWAY_RETURN_OFFSET - 2.15 && v < 1.8

function stationAxes([cx, , cz]: Vec3, sin: number, cos: number, mountain: boolean) {
  return (x: number, z: number) => {
    const dx = x + .5 - cx, dz = z + .5 - cz
    return { u: (dx * sin + dz * cos) * (mountain ? -1 : 1), v: dx * cos - dz * sin }
  }
}

/** Check the expanded terminal beyond the square already reserved by the platform survey. */
export function clearTerminal(site: Vec3, right: number[], mountain: boolean, clearCell: (x: number, z: number) => boolean) {
  const [cx, , cz] = site
  const axes = stationAxes(site, -right[1], right[0], mountain)
  for (let dx = -STATION_RADIUS; dx <= STATION_RADIUS; dx++) for (let dz = -STATION_RADIUS; dz <= STATION_RADIUS; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) <= 6) continue
    const x = Math.floor(cx) + dx, z = Math.floor(cz) + dz, { u, v } = axes(x, z)
    if ((insideDeck(u, v) || insideBay(u, v)) && !clearCell(x, z)) return false
  }
  return true
}

/** Keep both incoming lanes and the turnaround clear under the terminal roof. */
export function stampCablewayStation(brush: VoxelBrush, route: CablewayRoute, mountain: boolean, ground: Ground) {
  const site = mountain ? route.mountain : route.valley, [cx, y, cz] = site
  const yaw = cablewayYaw(route), sin = Math.sin(yaw), cos = Math.cos(yaw)
  const axes = stationAxes(site, sin, cos, mountain)
  const next = route.nodes[mountain ? route.nodes.length - 2 : 1]
  const end = route.nodes[mountain ? route.nodes.length - 1 : 0]
  const run = Math.hypot(next[0] - cx, next[2] - cz)
  const roof = stationTop(route, mountain) - 1
  const floor = mountain ? Block.SlateMosaic : Block.LarchBoards
  for (let x = Math.max(brush.minX, Math.floor(cx) - STATION_RADIUS); x <= Math.min(brush.maxX, Math.floor(cx) + STATION_RADIUS); x++) {
    for (let z = Math.max(brush.minZ, Math.floor(cz) - STATION_RADIUS); z <= Math.min(brush.maxZ, Math.floor(cz) + STATION_RADIUS); z++) {
      const { u, v } = axes(x, z)
      const outside = !insideDeck(u, v), bay = insideBay(u, v)
      if (outside && !bay) continue
      const groundY = ground(x, z)
      const cabinY = spanPoint(end, next, Math.max(0, u / run))[1] - CABLEWAY_ROPE_HEIGHT
      const slope = Math.abs((next[1] - end[1]) / run)
      const level = bay ? Math.min(y - 2, Math.floor(cabinY - 2.4 * slope) - 2) : y - 1
      if (outside) {
        if (groundY > level) brush.fill([x, level + 1, z], [x, groundY + 1, z], Block.Air)
        continue
      }
      if (groundY < level) brush.fill([x, groundY + 1, z], [x, level, z], Block.GraniteAshlar)
      brush.fill([x, level + 1, z], [x, Math.max(groundY + 1, roof), z], Block.Air)
      brush.write(x, level, z, bay ? Block.BasaltBricks : v >= 1.65 && v < 2.65 ? Block.BrassPanel : floor)
      const rim = v > 3.45 || v < STATION_LEFT + .65
      const rear = u <= rearWall
      const post = rim && (u > 3.05 || rear)
      if (post) brush.fill([x, y, z], [x, roof - 1, z], mountain ? Block.BasaltColumn : Block.RedwoodBoards)
      if (rear && !post) {
        brush.fill([x, y, z], [x, roof - 1, z], mountain ? Block.SlateAshlar : Block.WoodPaneling)
        if (Math.abs(v) > 1 && Math.abs(v) < 3.25) brush.fill([x, y + 1, z], [x, y + 2, z],
          Block.IronWindow + Number(Math.abs(sin) > Math.abs(cos)))
      }
      if (mountain && (rim || u > 3.25 || rear)) {
        brush.fill([x, roof - 1, z], [x, roof, z], Block.TinPlate)
        if (rim && u < 2.5) brush.write(x, roof - 2, z, Block.GraphiteClinker)
      } else if (rim && Math.abs(u) < 3) brush.write(x, roof - 1, z, Block.GraphiteClinker)
      if (Math.abs(v) > 2.7 && Math.abs(v) < 3.7 && Math.abs(u) < .8) brush.write(x, roof - 2, z, Block.CopperLantern)
      const eave = Math.abs(v) > 3 ? 0 : 1
      if (mountain) brush.write(x, roof + 1, z, Block.SlateAshlar)
      else brush.fill([x, roof, z], [x, roof + eave, z], Block.CopperPanel)
    }
  }
}

export function stationTop(route: CablewayRoute, mountain: boolean) {
  const [x, y, z] = mountain ? route.mountain : route.valley
  const near = route.nodes[mountain ? route.nodes.length - 2 : 1]
  const run = Math.hypot(near[0] - x, near[2] - z)
  return y + CABLEWAY_ROPE_HEIGHT + 3 + Math.ceil(Math.max(0, (near[1] - y - CABLEWAY_ROPE_HEIGHT) / run) * 4.7)
}
