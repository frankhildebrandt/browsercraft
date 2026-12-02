import { CABLEWAY_CARS, cablewayFrame } from '../world/cableway/service'
import type { CablewayRoute } from '../world/cableway/route'
import type { Vec3 } from '../world/grid'
import type { MetroNetwork } from '../world/metro/network'
import { metroObstacle, vehicleOverlaps } from './metro-collisions'

/** Stop a pedestrian at the vehicle exterior; a passenger enters through the separate boarding action. */
export function transitObstacle(metro: MetroNetwork | undefined, routes: readonly CablewayRoute[], origin: Vec3, time: number) {
  const wagon = metroObstacle(metro, origin, time)
  const gondolas: ((candidate: Vec3) => boolean)[] = []
  for (const route of routes) for (const car of CABLEWAY_CARS) {
    const { position, yaw } = cablewayFrame(route, time, car)
    if (Math.abs(origin[1] - position[1]) > 5 || Math.hypot(origin[0] - position[0], origin[2] - position[2]) > 6) continue
    const overlaps = (p: Vec3) => vehicleOverlaps(position, yaw, 1.24, 1.58, -.1, 2.58, p)
    if (!overlaps(origin)) gondolas.push(overlaps)
  }
  if (!gondolas.length) return wagon
  return (candidate: Vec3) => !!wagon?.(candidate) || gondolas.some(overlaps => overlaps(candidate))
}
