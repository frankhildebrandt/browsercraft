import type { ChartPoint } from '../world/sea-chart'

/** Mark the landing with the same mint diamond at every chart scale. */
export function drawMapDock(context: CanvasRenderingContext2D, [x, y]: ChartPoint) {
  context.save()
  context.translate(x, y)
  context.beginPath()
  context.moveTo(0, -7)
  context.lineTo(7, 0)
  context.lineTo(0, 7)
  context.lineTo(-7, 0)
  context.closePath()
  context.strokeStyle = '#102126'
  context.lineWidth = 5
  context.stroke()
  context.fillStyle = '#9af4db'
  context.fill()
  context.restore()
}
