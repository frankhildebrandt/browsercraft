import { changeFolk, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import type { Avatar } from '../src/characters/appearance'
import { emptyGear, gearSlots } from '../src/characters/wardrobe'
import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import type { SceneFigure, SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1

// Presentation, skin, hair color, shirt and trousers dye of each sample Wegmensch.
const samples = [[0, 2, 2, 23, 6], [1, 1, 4, 13, 31], [0, 5, 0, 26, 3], [1, 3, 6, 19, 5]] as const

function wegmensch([presentation, skin, hairColor, shirt, trousers]: typeof samples[number]): Avatar {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  Object.assign(appearance.features, { presentation, skin, hairColor })
  for (const slot of gearSlots) appearance.gear[slot] = emptyGear()
  appearance.baseClothing = { shirt: shirt + 1, trousers: trousers + 1 }
  return encodeAppearance(appearance)
}

/** The painted Wegmensch figures in the game renderer, standing or walking; `figuren=alt` shows the modular ones. */
export default defineScene(parameters => {
  const motion = parameters.choice('bewegung', 'Idle', ['Idle', 'Walk', 'Run']) as SceneFigure['motion']
  const heroFigures = parameters.choice('figuren', 'neu', ['neu', 'alt']) === 'neu'
  const figures: SceneFigure[] = samples.map((sample, index) => ({
    avatar: wegmensch(sample), position: [(index - 1.5) * 1.15, y, 0], yaw: 0, motion,
  }))
  const front: SceneView = { name: 'reihe', eye: [0, y + 1.3, -5], target: [0, y + .9, 0], figures, heroFigures, motionStep: .2 }
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-8, y - 1, -8], [8, y - 1, 8], Block.CutStone)
    },
    views: [
      front,
      { ...front, name: 'dreiviertel', eye: [-3, y + 1.6, -3.2], target: [-.4, y + .95, 0] },
      { ...front, name: 'nah', eye: [-1.45, y + 1.6, -1.25], target: [-1.6, y + 1.48, 0] },
      { ...front, name: 'abend', time: 330, eye: [1.5, y + 1.4, -2.6], target: [.9, y + 1.0, 0] },
    ],
  }
})
