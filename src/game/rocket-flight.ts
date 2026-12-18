import { mix, smoothstep } from 'slop3.js/animation/interpolation'
import { gazeAt, mixAngle } from 'slop3.js/camera/tracking'
import type { Vec3 } from '../world/grid'
import type { RocketStation } from '../world/moon/rocket-station'
import type { FlightDestination } from '../world/sea-chart'
import { EYE, type Pose } from './player'
import { Passage } from './passage'

const LIFT = 6.8
const APPROACH = 7.4

export interface RocketFrame { height: number; thrust: number; space: number }

/** Use the pilot's camera on the open approach. Elsewhere a sweep could cross the gantry or landing gear. */
function launchCamera(pilot: Pose, station: RocketStation) {
  const [x, , z] = pilot.position
  const ahead = z - station.rocket[2]
  const centered = Math.abs(x - station.rocket[0]) <= 2
  return ahead >= 9 || centered && ahead >= 4 ? pilot : station.arrival(EYE)
}

/** Fly one shared rocket between two pads. In orbit the camera is relative to the ship on both sides of the transfer. */
export class RocketFlight extends Passage<'orbit'> {
  constructor(readonly destination: FlightDestination) { super('orbit', LIFT, 2.4, APPROACH) }

  get title() { return this.destination.name ?? 'Unbekannter Mond' }

  label(source: string) {
    if (this.phase === 'departure') return this.elapsed < 1.8 ? 'Triebwerke zünden' : `Start von ${source}`
    if (this.phase === 'orbit') return this.failure ? 'Flug abgebrochen' : 'Im Orbit'
    if (this.failure) return 'Rückkehr zur Startrampe'
    return this.arrivalProgress < .74 ? 'Landeanflug' : 'Aufgesetzt'
  }

  view(pilot: Pose, station: RocketStation) {
    const camera = this.berthing && !this.failure ? pilot : launchCamera(pilot, station)
    const lift = this.phase === 'departure' ? this.elapsed / LIFT : 1 - this.arrivalProgress
    const reveal = smoothstep(0, .28, lift)
    const burn = Math.max(0, (lift - .28) / .72)
    const height = 140 * burn ** 2.6
    const space = smoothstep(36, 112, height)
    const thrust = smoothstep(.18, .34, lift) * (1 - space * .26)
    const [x, y, z] = station.rocket
    const dx = camera.position[0] - x, dz = camera.position[2] - z
    const pass = this.skipping || this.phase === 'departure' ? 0 : this.berthing ? 1 : smoothstep(0, this.crossing, this.elapsed)
    const azimuth = mixAngle(Math.atan2(dx, dz), .44 - .88 * pass + .3 * burn, reveal)
    const radius = mix(Math.hypot(dx, dz), 18 + space * 3, reveal)
    const eye: Vec3 = reveal === 0 ? camera.position : [x + Math.sin(azimuth) * radius,
      mix(camera.position[1], y + 6 + height - 8 * burn, reveal), z + Math.cos(azimuth) * radius]
    const aim = gazeAt(eye, [x, y + height + 4.7, z])
    return {
      eye, yaw: mixAngle(camera.yaw, aim.yaw, reveal), pitch: mix(camera.pitch, aim.pitch, reveal),
      rocket: { height, thrust, space }, progress: this.progress, arrivalProgress: this.arrivalProgress,
      land: 1 - space, seaMist: 0, skyTurn: 0, skyOrigin: [eye[0], eye[2]] as [number, number],
      rider: { pose: pilot, motion: 'Idle' as const, visible: false },
    }
  }
}
