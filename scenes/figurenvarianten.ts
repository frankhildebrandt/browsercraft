import { changeFolk, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { emptyGear, gearSlots } from '../src/characters/wardrobe'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'
import { Block } from '../src/world/block-ids'

const y = FLAT_FLOOR_Y + 1
const variants = [
  { head: 0, hair: 1, beard: 0, eyes: 0, brows: 0, nose: 1, mouth: 0, markings: 0, traits: 1 },
  { head: 1, hair: 3, beard: 2, eyes: 2, brows: 2, nose: 2, mouth: 1, markings: 4, traits: 2 },
  { head: 2, hair: 7, beard: 4, eyes: 5, brows: 3, nose: 4, mouth: 4, markings: 3, traits: 0 },
  { head: 3, hair: 6, beard: 5, eyes: 6, brows: 4, nose: 3, mouth: 6, markings: 7, traits: 2 },
]

function row(folk: number, name: string, presentation = 0): SceneView {
  const height = folk === 5 ? 1.66 : 1.48
  const spacing = folk === 5 ? 1.18 : .78
  return {
    name, eye: [0, y + height + .08, -spacing * 2.20], target: [0, y + height, 0], heroFigures: true,
    figures: variants.map((features, i) => {
      const appearance = defaultAppearance('taro')
      changeFolk(appearance, folk)
      Object.assign(appearance.features, features, { presentation, paint: 19, iris: 6 })
      if (presentation === 1) {
        appearance.baseClothing = { shirt: [0, 3, 14, 7][i], trousers: [0, 5, 1, 15][i] }
      }
      for (const slot of gearSlots) appearance.gear[slot] = emptyGear()
      return { avatar: encodeAppearance(appearance), position: [(1.5 - i) * spacing, y, 0], yaw: .16 }
    }),
  }
}

function hands(folk: number, name: string, presentation = 0): SceneView {
  const hero = row(folk, name, presentation)
  return { ...hero, avatar: hero.figures![0].avatar, figures: [], hand: Block.Stone, offhandTorch: Block.Torch }
}

export default defineScene(() => ({
  chunks: { x: [-1, 0], z: [-1, 0] },
  build(scene) { scene.fill([-8, y - 1, -8], [8, y - 1, 8], Block.CutStone) },
  views: [
    row(0, 'wegmenschen'), row(5, 'auerochsen'), row(5, 'auerochsen-frau', 1),
    hands(0, 'ich-wegmensch'), hands(5, 'ich-auerochse'), hands(5, 'ich-auerochsen-frau', 1),
  ],
}))
