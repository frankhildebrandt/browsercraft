import { cablewayFrame, cablewayYaw } from '../world/cableway/service'
import type { CablewayRoute } from '../world/cableway/route'
import type { Vec3 } from '../world/grid'
import type { MetroNetwork } from '../world/metro/network'
import { metroObstacle, vehicleOverlaps } from './metro-collisions'

/** Stop a pedestrian at the vehicle exterior; a passenger enters through the separate boarding action. */
export function transitObstacle(metro: MetroNetwork | undefined, routes: readonly CablewayRoute[], origin: Vec3, time: number) {
  const wagon = metroObstacle(metro, origin, time)
  const gondolas = routes.flatMap(route => {
    const { position } = cablewayFrame(route, time)
    if (Math.abs(origin[1] - position[1]) > 5 || Math.hypot(origin[0] - position[0], origin[2] - position[2]) > 6) return []
    const overlaps = (p: Vec3) => vehicleOverlaps(position, cablewayYaw(route), 1.24, 1.58, -.1, 2.58, p)
    return overlaps(origin) ? [] : [overlaps]
  })
  if (!gondolas.length) return wagon
  return (candidate: Vec3) => !!wagon?.(candidate) || gondolas.some(overlaps => overlaps(candidate))
}
