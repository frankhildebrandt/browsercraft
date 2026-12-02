import { metroPathClear } from '../src/game/metro-collisions'
import { atCablewayDoor, cablewayArrival, cablewayFrame, cablewayPlatform, cablewaySeat, CABLEWAY_SEATS, isCablewayRide,
  type CablewayAction, type CablewayRide } from '../src/world/cableway/service'
import type { CablewayRoute } from '../src/world/cableway/route'
import type { BlockReader, Vec3 } from '../src/world/grid'
import type { Peer } from '../src/multiplayer/protocol'

interface Boarding {
  route: CablewayRoute
  command: CablewayAction
  peer: Peer
  time: number
  peers: Peer[]
  read: BlockReader
  clearLanding: (position: Vec3) => boolean
}
interface Move { position: Vec3; label: string; ride?: CablewayRide }

/** Validate doors, seats and the complete path between the platform and the cabin on the room clock. */
export function cablewayBoarding({ route, command, peer, time, peers, read, clearLanding }: Boarding): Move | string | undefined {
  if (command.type === 'cableway-exit') {
    if (!isCablewayRide(peer.ride)) return
    const frame = cablewayFrame(route, time, peer.ride.car)
    const { station, position } = frame
    if (!station) return 'Aussteigen ist an der nächsten Seilbahnstation möglich.'
    const seat = cablewaySeat(frame, peer.ride.seat)
    const door = cablewayPlatform(route, station)
    for (const along of [0, -.95, .95, -1.85, 1.85]) {
      const exit = cablewayPlatform(route, station, along)
      if (clearLanding(exit) && metroPathClear(read, seat, position, door, exit)) {
        return { position: exit, label: station === 'mountain' ? 'Bergstation · ' + route.name : 'Talstation · ' + route.name }
      }
    }
    return 'Der Ausstieg ist versperrt.'
  }
  const { station } = command
  if (peer.ride || !atCablewayDoor(route, station, peer.pose.position)) return
  const { car } = cablewayArrival(route, station, time)
  if (car === undefined) return 'Die Gondel ist unterwegs.'
  const occupied = new Set(peers.flatMap(({ ride }) =>
    isCablewayRide(ride) && ride.line === route.id && ride.car === car ? [ride.seat] : []))
  const seat = Array.from({ length: CABLEWAY_SEATS }, (_, i) => i).find(i => !occupied.has(i))
  if (seat === undefined) return 'Diese Gondel ist voll.'
  const frame = cablewayFrame(route, time, car)
  const destination = cablewaySeat(frame, seat)
  if (!metroPathClear(read, peer.pose.position, cablewayPlatform(route, station), frame.position, destination)) return 'Der Einstieg ist versperrt.'
  return { position: destination, label: 'Seilbahn · ' + route.name, ride: { kind: 'cableway', line: route.id, car, seat } }
}
