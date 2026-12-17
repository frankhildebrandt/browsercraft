import type { CablewayRoute } from '../world/cableway/route'
import type { ChartViewport } from 'slop3.js/navigation/viewport'

/** Draw the lift alignment and distinguish the upper terminal with a summit marker. */
export function drawCableways(ctx: CanvasRenderingContext2D, view: ChartViewport, routes: readonly CablewayRoute[]) {
  if (!routes.length) return
  ctx.save()
  ctx.font = 'bold 12px system-ui'
  ctx.lineJoin = 'round'
  for (const route of routes) {
    const [x, y] = view.project([route.valley[0], route.valley[2]])
    const [tx, ty] = view.project([route.mountain[0], route.mountain[2]])
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (const [px, , pz] of route.nodes) ctx.lineTo(...view.project([px, pz]))
    ctx.strokeStyle = '#292120'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.strokeStyle = '#ffc740'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, 4, 0, Math.PI * 2)
    ctx.moveTo(tx, ty - 6)
    ctx.lineTo(tx + 5, ty + 4)
    ctx.lineTo(tx - 5, ty + 4)
    ctx.closePath()
    ctx.strokeStyle = '#292120'
    ctx.fillStyle = '#ffc740'
    ctx.stroke()
    ctx.fill()
    if (Math.hypot(tx - x, ty - y) < 70) continue
    ctx.lineWidth = 3
    ctx.strokeText(route.name, tx + 8, ty + 4)
    ctx.fillText(route.name, tx + 8, ty + 4)
  }
  ctx.restore()
}
