import type { ChartPoint } from '../world/sea-chart'

export class ChartViewport {
  width = 0
  height = 0
  center: ChartPoint = [0, 0]
  scale = 1

  get midpoint(): ChartPoint { return [this.width / 2, this.height / 2] }

  project([x, y]: ChartPoint): ChartPoint {
    const [middleX, middleY] = this.midpoint
    return [middleX + (x - this.center[0]) * this.scale, middleY + (y - this.center[1]) * this.scale]
  }

  translate(dx: number, dy: number) {
    this.center = [this.center[0] - dx / this.scale, this.center[1] - dy / this.scale]
  }

  zoomAt([x, y]: ChartPoint, factor: number, minimum: number, maximum: number) {
    const [middleX, middleY] = this.midpoint
    const next = Math.min(maximum, Math.max(minimum, this.scale * factor))
    const offset = 1 / this.scale - 1 / next
    this.center = [this.center[0] + (x - middleX) * offset, this.center[1] + (y - middleY) * offset]
    this.scale = next
  }

  fit(points: ChartPoint[], paddingX: number, paddingY: number, detailScale: number) {
    if (!points.length) return
    let [left, top] = points[0]
    let [right, bottom] = points[0]
    for (const [x, y] of points) {
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
    this.center = [(left + right) / 2, (top + bottom) / 2]
    this.scale = Math.min(detailScale, (this.width - paddingX * 2) / (right - left),
      (this.height - paddingY * 2) / (bottom - top))
  }
}
