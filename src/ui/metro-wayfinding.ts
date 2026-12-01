import type { MetroStop } from '../world/metro/network'

export const metroLineColors = ['#77e5ff', '#ffa4ce', '#c0b1ff']

/** List the other lines reachable through this interchange, including the original dock hub. */
export function metroTransferLines(stop: MetroStop, stops: readonly MetroStop[]) {
  if (!stop.transfer) return []
  const peers = stops.filter(other => other.transfer && other.line !== stop.line && other.interchange === stop.interchange &&
    (stop.interchange !== undefined || stop.hub && other.hub))
  return [...new Set(peers.map(other => other.line))].sort((a, b) => a - b)
}

/** Paint a transfer label with the same line colors as the island map and return the reserved width. */
export function drawMetroTransfers(ctx: CanvasRenderingContext2D, lines: readonly number[], anchor: number, y: number,
  label = 'Umstieg', align: 'left' | 'right' = 'left') {
  if (!lines.length) return 0
  ctx.save()
  ctx.font = 'bold 23px system-ui'
  const labelWidth = Math.ceil(ctx.measureText(label).width) + 10
  const width = labelWidth + lines.length * 44 - 4
  let x = align === 'left' ? anchor : anchor - width
  ctx.textAlign = 'left'
  ctx.fillStyle = '#e3ece7'
  ctx.fillText(label, x, y)
  x += labelWidth
  ctx.textAlign = 'center'
  for (const line of lines) {
    ctx.fillStyle = metroLineColors[line]
    ctx.fillRect(x, y - 22, 40, 28)
    ctx.fillStyle = '#10232e'
    ctx.fillText(`U${line + 1}`, x + 20, y, 37)
    x += 44
  }
  ctx.restore()
  return width + 10
}
