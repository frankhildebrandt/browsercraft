import type { ChartViewport } from 'slop3.js/navigation/viewport'
import type { DockLayout } from '../world/dock'
import type { ChartPoint } from '../world/sea-chart'

export function drawMapPorts(context: CanvasRenderingContext2D, view: ChartViewport, dock: DockLayout) {
  const [x, , z] = dock.position
  const pier = view.project([x, z])
  const { station } = dock
  if (station) {
    const [rx, , rz] = station.rocket
    const pad = view.project([rx, rz])
    if (station.lunar) return drawRocket(context, pad)
    drawRocket(context, separateMarker(context, pad, pier))
  }
  drawMapDock(context, pier)
}

/** When the symbols would overlap, point back from the rocket to its true place on the side pier. */
function separateMarker(context: CanvasRenderingContext2D, pad: ChartPoint, pier: ChartPoint): ChartPoint {
  const dx = pad[0] - pier[0], dy = pad[1] - pier[1]
  const distance = Math.hypot(dx, dy)
  if (distance >= 20 || !distance) return pad
  const marker: ChartPoint = [pier[0] + dx * 20 / distance, pier[1] + dy * 20 / distance]
  context.save()
  context.beginPath()
  context.moveTo(...pad)
  context.lineTo(...marker)
  context.lineWidth = 2
  context.strokeStyle = '#ff9478'
  context.stroke()
  context.restore()
  return marker
}

function drawRocket(context: CanvasRenderingContext2D, [x, y]: ChartPoint) {
  context.save()
  context.translate(x, y)
  context.beginPath()
  context.moveTo(0, -9)
  context.lineTo(3, -4)
  context.lineTo(3, 1)
  context.lineTo(6, 6)
  context.lineTo(0, 4)
  context.lineTo(-6, 6)
  context.lineTo(-3, 1)
  context.lineTo(-3, -4)
  context.closePath()
  context.lineJoin = 'round'
  context.lineWidth = 4
  context.strokeStyle = '#102126'
  context.stroke()
  context.fillStyle = '#ff9478'
  context.fill()
  context.restore()
}

/** Mark the landing with the same mint diamond at every chart scale. */
function drawMapDock(context: CanvasRenderingContext2D, [x, y]: ChartPoint) {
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
