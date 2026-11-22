import type { Island } from '../multiplayer/protocol'
import { MOORED_BOAT } from '../world/dock'
import type { Vec3 } from '../world/grid'

const LEG_SECONDS = 5.4
const TURN_SECONDS = 1.6
const OPEN_SEA = 339
const distance = OPEN_SEA - MOORED_BOAT[2]

export interface BoatFrame {
  position: Vec3
  heading: number
  wake: number
}

const ease = (t: number) => t * t * (3 - 2 * t)

export class Voyage {
  phase: 'departure' | 'sea' | 'arrival' = 'departure'
  failure?: string
  accepted = false
  private elapsed = 0

  constructor(readonly destination: Island) {}

  advance(dt: number, ready: boolean): 'transfer' | 'landed' | undefined {
    this.elapsed += dt
    if (this.phase === 'departure' && this.elapsed >= LEG_SECONDS) {
      this.phase = 'sea'
      this.elapsed = 0
      return 'transfer'
    }
    if (this.phase === 'sea' && (this.accepted || this.failure) && ready && this.elapsed >= TURN_SECONDS) {
      this.phase = 'arrival'
      this.elapsed = 0
    }
    if (this.phase === 'arrival' && this.elapsed >= LEG_SECONDS) return 'landed'
  }

  frame() {
    const [x, y, z] = MOORED_BOAT
    const departure = this.phase === 'departure'
    const sea = this.phase === 'sea'
    const leg = Math.min(1, this.elapsed / LEG_SECONDS)
    const turn = ease(Math.min(1, this.elapsed / TURN_SECONDS))
    const legProgress = ease(departure ? leg : 1 - leg)
    const boat: BoatFrame = {
      position: [x + (sea ? 2.5 * Math.sin(turn * Math.PI) : 0), y, sea ? OPEN_SEA : z + distance * legProgress],
      heading: departure ? 0 : sea ? Math.PI * turn : Math.PI,
      wake: sea ? .28 * Math.sin(turn * Math.PI) : Math.min(1, Math.sin(leg * Math.PI) * 1.6),
    }
    const offsetX = departure ? 5.6 : sea ? 5.6 - turn * 1.3 : 4.3
    const eye: Vec3 = [boat.position[0] + offsetX, y + 3.5, boat.position[2] + 7.9]
    const yaw = Math.atan2(offsetX + .6, 9.35)
    const pitch = Math.atan2(-2.75, Math.hypot(offsetX + .6, 9.35))
    const progress = departure ? leg * .44 : sea ? .44 + turn * .12 : .56 + leg * .44
    return { boat, eye, yaw, pitch, progress }
  }
}
