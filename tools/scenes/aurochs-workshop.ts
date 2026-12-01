import { figureWorkshop, workshopAvatar } from './figure-workshop'
import type { SceneFigure, SceneView } from './scene'
import { FLAT_FLOOR_Y } from './scene-world'

const y = FLAT_FLOOR_Y + 1

/** Compare an aurochs with the reference figures at the same camera distance and light. */
function referenceViews(front: SceneView, presentation: 0 | 1): SceneView[] {
  const subject: SceneFigure = {
    avatar: workshopAvatar(5, presentation), position: [0, y, 0], yaw: 0, motion: front.figures?.[0]?.motion,
  }
  const solo = { ...front, figures: [subject] }
  const distance: SceneView = {
    ...solo, name: 'distanz', eye: [0, y + 1, -20], target: [0, y + 1, 0], weatherTime: 120,
  }
  return [
    { ...front, name: 'drehung', eye: [0, y + 1.18, -2.7], target: [0, y + 1.03, 0],
      figures: [0, .75, Math.PI].map((yaw, i) => ({ ...subject, position: [(1 - i) * 1.25, y, 0], yaw })) },
    { ...solo, name: 'kopf', eye: [-.47, y + 1.76, -1.2], target: [0, y + 1.62, 0] },
    { ...solo, name: 'profil', weatherTime: 5, eye: [2.4, y + 1.22, -.45], target: [0, y + 1.05, 0] },
    { ...solo, name: 'gehen', figures: [{ ...subject, motion: 'Walk' }],
      eye: [-1.6, y + 1.18, -1.95], target: [0, y + 1, 0] },
    { ...solo, name: 'abend', time: 224, sky: 'goldSunset',
      eye: [-.95, y + 1.25, -2.35], target: [0, y + 1.05, 0] },
    { ...front, name: 'gruppe', eye: [0, y + 1.23, -2.9], target: [0, y + 1.02, 0],
      figures: [
        { ...subject, avatar: workshopAvatar(0, 0), position: [1.13, y, 0] },
        subject,
        { ...subject, avatar: presentation === 0 ? workshopAvatar(0, 1) : workshopAvatar(5, 0), position: [-1.13, y, 0] },
      ] },
    distance,
    { ...distance, name: 'distanz-leer', figures: [] },
  ]
}

export function aurochsWorkshop(presentation: 0 | 1) {
  return figureWorkshop(5, presentation, [[14, 1], [7, 8], [17, 0], [15, 1]], front => referenceViews(front, presentation))
}
