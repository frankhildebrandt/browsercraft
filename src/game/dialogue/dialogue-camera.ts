import type { Vec3 } from '../../world/grid'
import type { Pose } from '../player'

/** How strongly the view zooms in on a speaking NPC. */
export const DIALOGUE_ZOOM = 1.3
/** Height above an NPC's feet that the view rests on: a little below the eyes, so the face sits in the upper third. */
const FACE_HEIGHT = 1.45
/** How fast the view turns to the NPC and zooms, as the share of the remaining way per second on a log scale. */
const EASE = 4.5

/** Yaw and pitch of a view at `eye` looking at `target`, in the convention of player poses. */
export function gazeAt(eye: Vec3, target: Vec3): Pick<Pose, 'yaw' | 'pitch'> {
  const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2]
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }
}

/** `from` moved toward `to` by `share` of the way, turning the short way round for angles. */
function approachAngle(from: number, to: number, share: number) {
  const offset = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + offset * share
}

/**
 * The cinematic view of a dialogue: while one is open it turns the player's view smoothly toward the face of the
 * NPC and zooms in; afterwards the zoom eases back while the view stays where it is.
 */
export class DialogueCamera {
  private current = 1

  /** The zoom factor of the view. */
  get zoom() { return this.current }

  /** Ease `pose` toward the face of the NPC whose feet are at `npc`, or ease the zoom back when there is none. */
  step(dt: number, pose: Pose, eye: Vec3, npc?: Vec3) {
    const share = 1 - Math.exp(-dt * EASE)
    this.current += ((npc ? DIALOGUE_ZOOM : 1) - this.current) * share
    if (Math.abs(this.current - 1) < .001) this.current = 1
    if (!npc) return
    const { yaw, pitch } = gazeAt(eye, [npc[0], npc[1] + FACE_HEIGHT, npc[2]])
    pose.yaw = approachAngle(pose.yaw, yaw, share)
    pose.pitch += (pitch - pose.pitch) * share
  }
}
