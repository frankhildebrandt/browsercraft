/** What the first-person view is showing right now. */
export interface ViewSituation {
  third: boolean
  playing: boolean
  riding: boolean
  photo: boolean
}

/**
 * Whether the held item, the hands and an off-hand torch are drawn in front of the camera: only in first person while
 * playing on foot, and never in a photo, which shows the world alone.
 */
export function showsEquipment({ third, playing, riding, photo }: ViewSituation) {
  return !third && playing && !riding && !photo
}
