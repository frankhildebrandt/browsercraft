import { changeFolk, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import type { Avatar } from '../src/characters/appearance'
import { emptyGear, gearSlots } from '../src/characters/wardrobe'
import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1

// Folk, presentation, hairstyle and beard of each bareheaded sample.
const samples = [
  [0, 1, 1, 0], [0, 0, 4, 4], [0, 1, 5, 0], [4, 1, 6, 0], [1, 0, 2, 0], [15, 1, 1, 0],
] as const

function bareheaded([folk, presentation, hair, beard]: typeof samples[number]): Avatar {
  const appearance = defaultAppearance()
  changeFolk(appearance, folk)
  Object.assign(appearance.features, { presentation, hair, beard })
  for (const slot of gearSlots) appearance.gear[slot] = emptyGear()
  return encodeAppearance(appearance)
}

/** Bareheaded faces and hairstyles of several folk, framed close for the painted shading. */
export default defineScene(() => {
  const spacing = .62
  const figures = samples.map((sample, index) => ({
    avatar: bareheaded(sample), position: [(index - (samples.length - 1) / 2) * spacing, y, 0] as [number, number, number], yaw: 0,
  }))
  const head = y + 1.58
  const front: SceneView = { name: 'koepfe', eye: [0, head, -2.3], target: [0, head - .02, 0], figures }
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-6, y - 1, -6], [6, y - 1, 6], Block.CutStone)
    },
    views: [
      front,
      { ...front, name: 'koepfe-seitlich', eye: [-1.7, head + .05, -1.6], target: [-.2, head - .05, 0] },
      { ...front, name: 'nah', eye: [-.95, head + .03, -.85], target: [-1.25, head - .02, 0] },
      { ...front, name: 'hinten', eye: [.6, head + .25, 1.9], target: [0, head - .05, 0] },
    ],
  }
})
