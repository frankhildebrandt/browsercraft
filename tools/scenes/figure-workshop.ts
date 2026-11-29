import { changeFolk, defaultAppearance, encodeAppearance } from '../../src/characters/appearance'
import type { Avatar } from '../../src/characters/appearance'
import { emptyGear, gearSlots } from '../../src/characters/wardrobe'
import { Block } from '../../src/world/block-ids'
import { defineScene } from './scene'
import type { SceneFigure, SceneView } from './scene'
import { FLAT_FLOOR_Y } from './scene-world'

const y = FLAT_FLOOR_Y + 1

/** A figure of the given folk without equipment, as the editor creates him. */
export function workshopAvatar(folkIndex: number, presentation: number, skin?: number, hairColor?: number): Avatar {
  const appearance = defaultAppearance()
  changeFolk(appearance, folkIndex)
  if (skin !== undefined) appearance.features.skin = skin
  if (hairColor !== undefined) appearance.features.hairColor = hairColor
  appearance.features.presentation = presentation
  for (const slot of gearSlots) appearance.gear[slot] = emptyGear()
  return encodeAppearance(appearance)
}

/** The selected figure in the game renderer, beside a Wegmensch for scale, from all sides. */
export const figureWorkshop = (folk: number, presentation: number, swatches: readonly [number, number][] = [],
  extraViews?: (front: SceneView) => SceneView[], portraitHeight = 1.65) => defineScene(parameters => {
  const motion = parameters.choice('bewegung', 'Idle', ['Idle', 'Walk', 'Run', 'Jump', 'Swim', 'Work']) as SceneFigure['motion']
  const figures: SceneFigure[] = [
    { avatar: workshopAvatar(folk, presentation), position: [-.7, y, 0], yaw: 0, motion },
    { avatar: workshopAvatar(folk, presentation), position: [.6, y, 0], yaw: Math.PI / 2, motion },
    { avatar: workshopAvatar(0, 0), position: [1.7, y, 0], yaw: 0, motion },
  ]
  const front: SceneView = { name: 'vorne', eye: [.3, y + 1.4, -3.6], target: [.3, y + 1, 0], figures, heroFigures: true, motionStep: .2 }
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-8, y - 1, -8], [8, y - 1, 8], Block.CutStone)
    },
    views: [
      front,
      ...(extraViews?.(front) ?? []),
      ...(swatches.length ? [{ ...front, name: 'fellfarben', eye: [0, y + 1.2, -4], target: [0, y + 1, 0],
        figures: swatches.map(([skin, mane], i) => ({
          avatar: workshopAvatar(folk, presentation, skin, mane), position: [((swatches.length - 1) / 2 - i) * 1.05, y, 0], yaw: 0, motion,
        })),
      } satisfies SceneView] : []),
      { ...front, name: 'dreiviertel', eye: [-3.2, y + 1.7, -3], target: [-.5, y + 1.05, 0] },
      { ...front, name: 'nah', eye: [-1.2, y + portraitHeight + .25, -1.5], target: [-.7, y + portraitHeight, 0] },
      { ...front, name: 'hinten', eye: [-.5, y + 1.5, 4], target: [-.2, y + 1, 0] },
    ],
  }
})
