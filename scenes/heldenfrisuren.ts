import { changeFolk, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import type { Avatar } from '../src/characters/appearance'
import { emptyGear, gearSlots } from '../src/characters/wardrobe'
import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import type { SceneFigure, SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1
const hairColors = [2, 0, 5, 3, 6, 1, 4, 12, 7]

function wegmensch(presentation: number, hair: number, beard: number, index: number): Avatar {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  const color = hairColors[index % hairColors.length]
  Object.assign(appearance.features, { presentation, hair, beard, hairColor: color, beardColor: color, skin: 1 + index % 4 })
  for (const slot of gearSlots) appearance.gear[slot] = emptyGear()
  appearance.baseClothing = { shirt: 1 + (index * 5) % 30, trousers: 1 + (index * 3) % 30 }
  return encodeAppearance(appearance)
}

/** Every hairstyle of the painted Wegmenschen in a row; the men also show the beards. */
export default defineScene(parameters => {
  const presentation = parameters.choice('figur', 'mann', ['mann', 'frau']) === 'mann' ? 0 : 1
  const turn = Number(parameters.choice('drehung', '0', ['0', '90', '180'])) * Math.PI / 180
  const spacing = .9
  // Views were framed for a spacing of .62; `at` keeps them on the same figures.
  const at = (x: number) => x * spacing / .62
  const figures: SceneFigure[] = Array.from({ length: 9 }, (_, hair) => ({
    avatar: wegmensch(presentation, hair, presentation ? 0 : [0, 1, 2, 3, 4, 5, 1, 4, 2][hair], hair),
    position: [(hair - 4) * spacing, y, 0], yaw: turn,
  }))
  const head = y + 1.55
  const row: SceneView = { name: 'frisuren', eye: [0, head + .1, -5.8], target: [0, head - .05, 0], figures, heroFigures: true }
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-8, y - 1, -8], [8, y - 1, 8], Block.CutStone)
    },
    views: [
      row,
      { ...row, name: 'links', eye: [at(-1.9), head + .05, -1.5], target: [at(-1.6), head - .02, 0] },
      { ...row, name: 'mitte', eye: [at(.2), head + .05, -1.5], target: [at(.3), head - .02, 0] },
      { ...row, name: 'gesicht', eye: [at(-.95), head + .02, -.75], target: [at(-1.24), head - .02, 0] },
      { ...row, name: 'gesicht-abend', time: 330, eye: [at(.32), head + .02, -.7], target: [at(.6), head - .02, 0] },
      { ...row, name: 'rechts', eye: [at(1.9), head + .05, -1.5], target: [at(1.6), head - .02, 0] },
    ],
  }
})
