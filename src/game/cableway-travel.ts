import { atCablewayDoor, cablewayFrame, cablewayRunningTime, CABLEWAY_DWELL, type CablewayRide, type CablewayStation } from '../world/cableway/service'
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
    const { station, descending } = cablewayFrame(route, time)
    return station ? 'R · Aussteigen · ' + (station === 'valley' ? 'Talstation' : 'Bergstation ' + route.name) :
      'Seilbahn · Nächster Halt ' + destination(descending ? 'mountain' : 'valley', route)
  }
  const entrance = cablewayEntrance(routes, position)
  if (!entrance) return
  const { route, station } = entrance
  if (cablewayFrame(route, time).station === station) return 'R · Gondel zur ' + destination(station, route)
  const half = cablewayRunningTime(route) + CABLEWAY_DWELL
  const remaining = ((station === 'valley' ? 0 : half) - time % (half * 2) + half * 2) % (half * 2)
  return 'Seilbahn ' + route.name + ' · Gondel in ' + Math.ceil(remaining) + ' s'
}
