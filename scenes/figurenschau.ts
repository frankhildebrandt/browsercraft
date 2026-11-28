import { changeFolk, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import type { Avatar } from '../src/characters/appearance'
import { folk } from '../src/characters/catalog'
import { folkLoadouts } from '../src/characters/folk-loadouts'
import { equipWardrobe } from '../src/characters/outfits'
import { Block, Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import type { SceneFigure, SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1

/** Dress a folk in one of its three local outfits. */
function dressed(index: number, outfit: number, presentation = 1): Avatar {
  const appearance = defaultAppearance()
  changeFolk(appearance, index)
  appearance.features.presentation = presentation
  equipWardrobe(appearance, folkLoadouts[folk[index].anatomy][outfit])
  return encodeAppearance(appearance)
}

const lineup = (avatars: readonly Avatar[], motion?: SceneFigure['motion']): SceneFigure[] =>
  avatars.map((avatar, index) => ({ avatar, position: [(index - (avatars.length - 1) / 2) * 1.1, y, 0], yaw: 0, motion }))

/**
 * Show procedural figures in the game renderer and the first-person arms with an off-hand torch.
 */
export default defineScene(parameters => {
  const outfit = parameters.choice('kleidung', '0', ['0', '1', '2'])
  const folks = [0, 0, 1, 4, 5, 15]
  const avatars = folks.map((origin, index) => dressed(origin, Number(outfit), index % 2))
  const figures = lineup(avatars).map((figure, index) => index === 1 ? { ...figure, offhandTorch: Block.Torch } : figure)
  const front: SceneView = { name: 'reihe', eye: [0, y + 1.25, -5.4], target: [0, y + .95, 0], figures }
  const custom = avatars[0]
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-8, y - 1, -8], [8, y - 1, 8], Block.CutStone)
    },
    views: [
      front,
      { ...front, name: 'dreiviertel', eye: [-3.4, y + 1.55, -3.6], target: [.4, y + .95, .2] },
      { ...front, name: 'nah', eye: [-2.05, y + 1.62, -1.75], target: [-1.65, y + 1.35, 0] },
      { ...front, name: 'portraet', eye: [-1.95, y + 1.62, -.62], target: [-1.65, y + 1.56, 0] },
      { ...front, name: 'fackeltraeger', eye: [-.6, y + 1.5, -1.6], target: [-1.65, y + 1.1, 0], time: 340 },
      { ...front, name: 'koerper', eye: [-1.1, y + 1.05, -2.2], target: [-1.1, y + .9, 0] },
      { name: 'ego-nacht', eye: [0, y + 1.6, -4], target: [0, y + 1.4, 4], time: 340, offhandTorch: Block.Torch, avatar: custom },
      { name: 'ego-tag', eye: [0, y + 1.6, -4], target: [0, y + 1.4, 4], offhandTorch: Block.Torch, avatar: avatars[3] },
      { name: 'ego-schlicht', eye: [0, y + 1.6, -4], target: [0, y + 1.4, 4], time: 340, offhandTorch: Block.Torch, hand: Block.Boards },
      { name: 'ego-hacke', eye: [0, y + 1.6, -4], target: [0, y + 1.4, 4], time: 340, offhandTorch: Block.Torch, hand: Item.StonePick, avatar: custom },
      { name: 'ego-block', eye: [0, y + 1.6, -4], target: [0, y + 1.4, 4], hand: Block.Stone, avatar: custom },
    ],
  }
})
