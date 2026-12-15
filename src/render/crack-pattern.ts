import { strokeMask, strokeStage } from 'slop3.js/materials/stroke-mask'

export const CRACK_SIZE = 48
const strokes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[20, 19], [25, 23], [22, 28]],
  [[25, 23], [30, 20], [30, 16], [36, 13]],
  [[20, 19], [19, 15], [13, 12], [10, 5]],
  [[22, 28], [28, 34], [27, 39], [31, 43]],
  [[25, 23], [32, 28], [36, 28], [42, 34], [47, 35]],
  [[22, 28], [16, 31], [13, 37], [6, 37], [1, 43]],
  [[13, 12], [8, 14], [4, 12], [0, 16]],
  [[30, 16], [29, 11], [37, 6], [39, 0]],
]

export const crackStage = (progress: number) => strokeStage(progress, strokes.length)
export const crackPixels = () => strokeMask(CRACK_SIZE, strokes)
