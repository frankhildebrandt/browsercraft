import { cellIndex } from '../world/grid'
import type { UnicornPasture, UnicornVariant } from '../world/unicorn-habitats'
import { blendUnicornPose, type UnicornPose } from './unicorn-motion'

/** Reactive poses only. All other animals follow the shared island clock. */
export type UnicornSample = [home: number, kind: UnicornVariant, x: number, y: number, z: number,
  yaw: number, walk: number, gait: number, graze: number, stride: number, lookYaw: number]

const homeCell = ({ from: [x, y, z] }: UnicornPasture) => cellIndex(Math.floor(x), y, Math.floor(z))
const round = (n: number) => Math.round(n * 100) / 100

export function unicornSample(pasture: UnicornPasture, pose: UnicornPose): UnicornSample {
  const [x, y, z] = pose.position
  return [homeCell(pasture), pasture.variant, round(x), y, round(z), round(pose.yaw), round(pose.walk),
    round(pose.gait), round(pose.graze), round(pose.stride % (2 * Math.PI)), round(pose.lookYaw)]
}

type ReceivedPose = UnicornPose & { kind: UnicornVariant }

/** Interpolate adjacent room snapshots, including stride and heading when either crosses a full turn. */
export class UnicornSnapshots {
  private previous = new Map<number, ReceivedPose>()
  private current = new Map<number, ReceivedPose>()
  private time = 0
  private interval = 0

  receive(time: number, samples: readonly UnicornSample[] = []) {
    const spare = this.previous
    this.previous = this.current
    this.current = spare
    this.current.clear()
    for (const [home, kind, x, y, z, yaw, walk, gait, graze, stride, lookYaw] of samples) {
      this.current.set(home, { kind, position: [x, y, z], yaw, walk, gait, graze, stride, lookYaw })
    }
    this.interval = time - this.time
    this.time = time
  }

  pose(pasture: UnicornPasture, time: number): UnicornPose | undefined {
    if (!this.current.size) return
    const id = homeCell(pasture), latest = this.current.get(id)
    if (latest?.kind !== pasture.variant) return
    const earlier = this.previous.get(id)
    const pose = earlier?.kind === latest.kind && this.interval > 0 && this.interval < .3
      ? blendUnicornPose(earlier, latest, Math.max(0, Math.min(1, (time - this.time) / this.interval)))
      : latest
    const bounds = pasture.bounds
    const [x, , z] = pose.position
    // A block edit can shrink the local clearing before the next room snapshot arrives.
    if (bounds && (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ)) return
    return pose
  }
}
