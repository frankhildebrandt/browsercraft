import { FocusTrack } from 'slop3.js/camera/tracking'
import type { Vec3 } from '../../world/grid'
import type { Pose } from '../player'

/** How strongly the view zooms in on a speaking NPC. */
export const DIALOGUE_ZOOM = 1.3
/** Height above an NPC's feet that the view rests on: a little below the eyes, so the face sits in the upper third. */
const FACE_HEIGHT = 1.45
/** How fast the view turns to the NPC and zooms, as the share of the remaining way per second on a log scale. */
const EASE = 4.5

export { gazeAt } from 'slop3.js/camera/tracking'

/** Focus on a speaker's face and ease the zoom back when dialogue ends. */
export class DialogueCamera {
  private readonly focus = new FocusTrack(DIALOGUE_ZOOM, EASE)

  get zoom() { return this.focus.zoom }

  step(dt: number, pose: Pose, eye: Vec3, npc?: Vec3) {
    this.focus.step(dt, pose, eye, npc && [npc[0], npc[1] + FACE_HEIGHT, npc[2]])
  }
}
