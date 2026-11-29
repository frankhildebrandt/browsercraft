import { decodeAppearance, encodeAppearance } from '../src/characters/appearance'
import { figureWorkshop, workshopAvatar } from '../tools/scenes/figure-workshop'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1

export default figureWorkshop(2, 1, [], front => {
  const subject = { avatar: workshopAvatar(2, 1), position: [0, y, 0] as [number, number, number], yaw: 0 }
  const distance = { ...front, figures: [subject], weatherTime: 120,
    eye: [0, y + .85, -20] as [number, number, number], target: [0, y + .85, 0] as [number, number, number] }
  const head = { ...front, figures: [subject], target: [0, y + 1.32, 0] as [number, number, number] }
  return [
    { ...head, name: 'gesicht-vorne', eye: [0, y + 1.34, -.48] },
    { ...head, name: 'gesicht-schraeg', eye: [-.31, y + 1.34, -.38] },
    { ...head, name: 'gesicht-profil', eye: [-.48, y + 1.34, 0] },
    { ...distance, name: 'distanz' },
    { ...distance, name: 'distanz-leer', figures: [] },
    { ...front, name: 'merkmale', eye: [0, y + 1.4, -2.05], target: [0, y + 1.18, 0],
      figures: [0, 2, 6, 7].map((hair, i) => {
        const appearance = decodeAppearance(subject.avatar)!
        Object.assign(appearance.features, { hair, beard: i, head: i, nose: i, mouth: i, eyes: i, brows: i,
          traits: i % 3, markings: i * 2, paint: 18, iris: i, hairColor: i * 3, skin: [1, 5, 8, 12][i] })
        appearance.baseClothing = { shirt: i, trousers: i }
        return { ...subject, avatar: encodeAppearance(appearance), position: [(1.5 - i) * .68, y, 0] }
      }) },
    { ...front, name: 'gruppe', figures: [subject,
      { ...subject, position: [-1.1, y, 0], avatar: workshopAvatar(0, 0) },
      { ...subject, position: [1.2, y, 0], avatar: workshopAvatar(5, 0) }],
      eye: [0, y + 1.1, -3.25], target: [0, y + .95, 0] },
    { ...front, name: 'abend', figures: [subject], time: 330, eye: [-.75, y + 1.25, -1.9], target: [0, y + .86, 0] },
    { ...front, name: 'gehen', figures: [{ ...subject, motion: 'Walk' }], eye: [-1, y + 1, -2], target: [0, y + .8, 0] },
  ]
}, 1.24)
