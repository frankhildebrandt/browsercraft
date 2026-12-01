import { decodeAppearance, encodeAppearance } from '../src/characters/appearance'
import { Block } from '../src/world/block-ids'
import { figureWorkshop, workshopAvatar } from '../tools/scenes/figure-workshop'
import type { SceneFigure } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'
import { wayfarer, wayfarerViews } from '../tools/scenes/wayfarer-workshop'

const y = FLAT_FLOOR_Y + 1

const samples = [
  { hair: 6, beard: 0, head: 0, eyes: 8, mouth: 1, markings: 0, iris: 1 },
  { hair: 1, beard: 1, head: 1, eyes: 0, mouth: 0, markings: 1, iris: 3 },
  { hair: 7, beard: 0, head: 4, eyes: 2, mouth: 3, markings: 2, iris: 6 },
  { hair: 2, beard: 4, head: 5, eyes: 3, mouth: 4, markings: 5, iris: 8 },
]

function variants(): SceneFigure[] {
  return samples.map((features, i) => {
    const appearance = decodeAppearance(workshopAvatar(0, 1, [2, 0, 5, 3][i], [2, 6, 0, 3][i]))!
    Object.assign(appearance.features, features, { nose: i, brows: i, traits: i % 3, beardColor: i, paint: 19 })
    return { avatar: encodeAppearance(appearance), position: [(1.5 - i) * .74, y, 0], yaw: .16 }
  })
}

export default figureWorkshop(0, 1, [], front => {
  const figures = variants()
  return [
    ...wayfarerViews(front, 1),
    { ...front, name: 'merkmale', eye: [0, y + 1.57, -1.60], target: [0, y + 1.46, 0], figures },
    { ...front, name: 'ich-haende', avatar: figures[0].avatar, figures: [], hand: Block.Stone, offhandTorch: Block.Torch },
  ]
}, 1.49, wayfarer(1))
