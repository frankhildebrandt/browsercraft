import { decodeAppearance, encodeAppearance } from '../src/characters/appearance'
import { gearSlots } from '../src/characters/wardrobe'
import { Block } from '../src/world/block-ids'
import { equipmentSets, equipSamples } from '../tools/scenes/hero-equipment-samples'
import { workshopAvatar } from '../tools/scenes/figure-workshop'
import { defineScene } from '../tools/scenes/scene'
import type { SceneFigure, SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const ground = FLAT_FLOOR_Y + 1

export default defineScene(parameters => {
  const set = parameters.choice('satz', 'reise', equipmentSets)
  const slot = parameters.choice('platz', 'alle', ['alle', ...gearSlots] as const)
  const female = parameters.choice('gestalt', 'mann', ['mann', 'frau'] as const) === 'frau'
  const figures: SceneFigure[] = [0, 5].map((folk, index) => {
    const appearance = decodeAppearance(workshopAvatar(folk, female ? 1 : 0))!
    if (folk === 0) Object.assign(appearance.features, { hair: female ? 6 : 2, beard: female ? 0 : 4, markings: 0, iris: 1 })
    equipSamples(appearance, set, slot === 'alle' ? gearSlots : [slot])
    return { avatar: encodeAppearance(appearance), position: [(0.5 - index) * 1.52, ground, 0], yaw: 0 }
  })
  const front: SceneView = {
    name: 'vorne', eye: [0, ground + 1.12, -2.52], target: [0, ground + 1.03, 0],
    heroFigures: true, figures, weatherTime: 5, poseTime: 0,
  }
  const stride = (name: string, motion: 'Walk' | 'Run', poseTime: number): SceneView => ({
    ...front, name, poseTime, figures: figures.map(figure => ({ ...figure, motion, yaw: .82 })),
  })
  const sides: SceneFigure[] = figures.flatMap((figure, index) => [1, -1].map((sign, side) => ({
    ...figure, position: [(1.5 - index * 2 - side) * 1.24, ground, 0], yaw: sign * Math.PI / 2,
  })))
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) { scene.fill([-8, ground - 1, -8], [8, ground - 1, 8], Block.CutStone) },
    views: [
      front,
      { ...front, name: 'hinten', figures: figures.map(figure => ({ ...figure, yaw: Math.PI })) },
      { ...front, name: 'seiten', figures: sides, eye: [0, ground + 1.22, -3.2] },
      stride('gehen', 'Walk', .26), stride('laufen', 'Run', .16),
      { ...front, name: 'editor', editor: slot === 'alle' ? true : slot },
    ],
  }
})
