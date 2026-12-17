import { SnapshotPair } from 'slop3.js/simulation/snapshots'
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

function interpolate(earlier: ReceivedPose, latest: ReceivedPose, t: number) {
  return earlier.kind === latest.kind ? blendUnicornPose(earlier, latest, t) : latest
}

/** Interpolate adjacent room snapshots, including stride and heading when either crosses a full turn. */
export class UnicornSnapshots {
  private readonly poses = new SnapshotPair<number, ReceivedPose>(.3)

  receive(time: number, samples: readonly UnicornSample[] = []) {
    const current = this.poses.receive(time)
    for (const [home, kind, x, y, z, yaw, walk, gait, graze, stride, lookYaw] of samples) {
      current.set(home, { kind, position: [x, y, z], yaw, walk, gait, graze, stride, lookYaw })
    }
  }

  pose(pasture: UnicornPasture, time: number): UnicornPose | undefined {
    if (!this.poses.size) return
    const id = homeCell(pasture)
    if (this.poses.latest(id)?.kind !== pasture.variant) return
    const pose = this.poses.sample(id, time, interpolate)
    if (!pose) return
    const bounds = pasture.bounds
    const [x, , z] = pose.position
    // A block edit can shrink the local clearing before the next room snapshot arrives.
    if (bounds && (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ)) return
    return pose
  }
}
