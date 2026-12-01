import { decodeAppearance, encodeAppearance } from '../../src/characters/appearance'
import { workshopAvatar } from './figure-workshop'
import type { SceneFigure, SceneView } from './scene'
import { FLAT_FLOOR_Y } from './scene-world'

const y = FLAT_FLOOR_Y + 1

/** Use the haircut, beard and work clothes of the corresponding concept sheet. */
export function wayfarer(presentation: 0 | 1, shirt = 0, trousers = 0, skin?: number) {
  const appearance = decodeAppearance(workshopAvatar(0, presentation, skin))!
  Object.assign(appearance.features, { hair: presentation === 0 ? 2 : 6, beard: presentation === 0 ? 4 : 0, markings: 0, iris: 1 })
  appearance.baseClothing = { shirt, trousers }
  return encodeAppearance(appearance)
}

/** Compare the two human figures under identical lights and at the same camera distance. */
export function wayfarerViews(front: SceneView, presentation: 0 | 1): SceneView[] {
  const subject: SceneFigure = { avatar: wayfarer(presentation), position: [0, y, 0], yaw: 0, motion: front.figures?.[0]?.motion }
  const solo = { ...front, figures: [subject] }
  const portrait: Pick<SceneView, 'eye' | 'target'> = presentation === 0
    ? { eye: [-.29, y + 1.6, -.64], target: [0, y + 1.49, 0] }
    : { eye: [-.18, y + 1.48, -.40], target: [0, y + 1.36, 0] }
  const distance: SceneView = {
    ...solo, name: 'distanz', eye: [0, y + .95, -20], target: [0, y + .95, 0], weatherTime: 120,
  }
  const colourRow = (avatars: SceneFigure['avatar'][]): SceneFigure[] => avatars.map((avatar, i) => ({
    ...subject, avatar, position: [(1.5 - i) * .85, y, 0], yaw: .18,
  }))
  return [
    { ...front, name: 'drehung', eye: [0, y + 1.07, -2.35], target: [0, y + .85, 0],
      figures: [0, .8, Math.PI].map((yaw, i) => ({ ...subject, position: [(1 - i) * 1.02, y, 0], yaw })) },
    { ...solo, name: 'kopf', ...portrait },
    { ...solo, name: 'profil', eye: [1.95, y + 1.02, -.38], target: [0, y + .87, 0], weatherTime: 5 },
    { ...solo, name: 'gehen', figures: [{ ...subject, motion: 'Walk' }],
      eye: [-1.25, y + 1.1, -1.65], target: [0, y + .88, 0] },
    { ...solo, name: 'abend', time: 224, sky: 'goldSunset',
      eye: [-.85, y + 1.2, -1.9], target: [0, y + .88, 0] },
    { ...front, name: 'gruppe', eye: [0, y + 1.2, -3.1], target: [0, y + 1, 0],
      figures: [{ ...subject, avatar: presentation === 0 ? workshopAvatar(0, 1) : wayfarer(0), position: [1.04, y, 0] },
        subject, { ...subject, avatar: workshopAvatar(5, 0), position: [-1.13, y, 0] }] },
    { ...front, name: 'kleidung', eye: [0, y + 1.13, -2.85], target: [0, y + .87, 0],
      figures: colourRow([[0, 0], [24, 7], [14, 32], [27, 4]].map(([shirt, trousers]) => wayfarer(presentation, shirt, trousers))) },
    { ...front, name: 'hauttoene', eye: [0, y + 1.36, -2.35], target: [0, y + 1.20, 0],
      figures: colourRow([2, 7, 17, 0].map(skin => wayfarer(presentation, 0, 0, skin))) },
    distance, { ...distance, name: 'distanz-leer', figures: [] },
  ]
}
