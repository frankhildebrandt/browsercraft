import { atCablewayDoor, cablewayArrival, cablewayFrame, type CablewayRide, type CablewayStation } from '../world/cableway/service'
import type { CablewayRoute } from '../world/cableway/route'
import type { Vec3 } from '../world/grid'

export function cablewayEntrance(routes: readonly CablewayRoute[], position: Vec3) {
  for (const route of routes) for (const station of ['valley', 'mountain'] as const) {
    if (atCablewayDoor(route, station, position)) return { route, station }
  }
}

function destination(station: CablewayStation, route: CablewayRoute) {
  return station === 'valley' ? 'Bergstation ' + route.name : 'Talstation'
}

export function cablewayHint(routes: readonly CablewayRoute[], position: Vec3, time: number, ride?: CablewayRide) {
  if (ride) {
    const route = routes.find(route => route.id === ride.line)
    if (!route) return
    const { station, descending } = cablewayFrame(route, time, ride.car)
    return station ? 'R · Aussteigen · ' + (station === 'valley' ? 'Talstation' : 'Bergstation ' + route.name) :
      'Seilbahn · Nächster Halt ' + destination(descending ? 'mountain' : 'valley', route)
  }
  const entrance = cablewayEntrance(routes, position)
  if (!entrance) return
  const { route, station } = entrance
  const { car, wait } = cablewayArrival(route, station, time)
  if (car !== undefined) return 'R · Einsteigen · ' + destination(station, route)
  return 'Seilbahn ' + route.name + ' · Gondel in ' + Math.ceil(wait) + ' s'
}
