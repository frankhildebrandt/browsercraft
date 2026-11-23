export const CRACK_SIZE = 48
const STAGES = 8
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

export function crackStage(progress: number) {
  return progress > 0 ? Math.min(STAGES, Math.ceil(progress * STAGES)) : 0
}

/** Store the first visible stage and the edge color on a shared pixel grid. */
export function crackPixels() {
  const pixels = new Uint8Array(CRACK_SIZE * CRACK_SIZE * 4)
  function put(x: number, y: number, stage: number, edge: boolean) {
    if (x >= CRACK_SIZE) return
    const i = (x + y * CRACK_SIZE) * 4
    if (pixels[i] && (edge || !pixels[i + 1])) return
    pixels[i] = Math.min(pixels[i] || stage, stage)
    pixels[i + 1] = edge ? 255 : 0
    pixels[i + 3] = 255
  }
  for (const [stage, stroke] of strokes.entries()) {
    for (let i = 1; i < stroke.length; i++) {
      const [fromX, fromY] = stroke[i - 1]
      const [toX, toY] = stroke[i]
      const steps = Math.max(1, Math.abs(toX - fromX), Math.abs(toY - fromY))
      for (let j = 0; j <= steps; j++) {
        const x = Math.round(fromX + (toX - fromX) * j / steps)
        const y = Math.round(fromY + (toY - fromY) * j / steps)
        put(x, y, stage + 1, false)
        put(x + 1, y, stage + 1, true)
      }
    }
  }
  return pixels
}
