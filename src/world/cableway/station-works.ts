import { Block } from '../block-ids'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import { CABLEWAY_ROPE_HEIGHT, spanPoint, type CablewayRoute } from './route'
import { cablewayYaw } from './service'

export const STATION_RADIUS = 10
type Ground = (x: number, z: number) => number

/** Build the terminal around its actual rope approach, keeping the incoming cabin bay open below the deck. */
export function stampCablewayStation(brush: VoxelBrush, route: CablewayRoute, mountain: boolean, ground: Ground) {
  const [cx, y, cz] = mountain ? route.mountain : route.valley
  const yaw = cablewayYaw(route), sin = Math.sin(yaw), cos = Math.cos(yaw)
  const next = route.nodes[mountain ? route.nodes.length - 2 : 1]
  const end = route.nodes[mountain ? route.nodes.length - 1 : 0]
  const run = Math.hypot(next[0] - cx, next[2] - cz)
  const roof = stationTop(route, mountain) - 1
  const floor = mountain ? Block.SlateMosaic : Block.LarchBoards
  for (let x = Math.max(brush.minX, Math.floor(cx) - STATION_RADIUS); x <= Math.min(brush.maxX, Math.floor(cx) + STATION_RADIUS); x++) {
    for (let z = Math.max(brush.minZ, Math.floor(cz) - STATION_RADIUS); z <= Math.min(brush.maxZ, Math.floor(cz) + STATION_RADIUS); z++) {
      const dx = x + .5 - cx, dz = z + .5 - cz
      const u = (dx * sin + dz * cos) * (mountain ? -1 : 1), v = dx * cos - dz * sin
      const outside = Math.abs(u) > 4.65 || Math.abs(v) > 4.65
      const bay = Math.abs(v) < 1.80 && u > -2.40
      if (outside && !(bay && u < 8)) continue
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
      const rim = Math.abs(v) > 3.45
      const rear = u < -3.2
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
