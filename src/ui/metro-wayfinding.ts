import type { MetroNetwork, MetroStop } from '../world/metro/network'
import type { MetroFrame } from '../world/metro/timetable'
import { metroExitSides } from '../game/metro-collisions'

export const metroLineColors = ['#77e5ff', '#ffa4ce', '#c0b1ff']

/** List the other lines reachable through this interchange, including the original dock hub. */
export function metroTransferLines(stop: MetroStop, stops: readonly MetroStop[]) {
  if (!stop.transfer) return []
  const peers = stops.filter(other => other.transfer && other.line !== stop.line && other.interchange === stop.interchange &&
    (stop.interchange !== undefined || stop.hub && other.hub))
  return [...new Set(peers.map(other => other.line))].sort((a, b) => a - b)
}

/** Follow this platform's circuit, skipping the repeated stop on a turnaround. */
export function metroDeparture(stop: MetroStop, network: MetroNetwork, returning: boolean) {
  const line = network.lines[stop.line]
  const { stops, track } = returning && line.reverse ? line.reverse : line
  const i = stops.findIndex(visit => visit.id === stop.id && !!visit.returning === returning)
  const point = stops[i]?.point
  const direction = point !== undefined && track[point + 1]
    ? Math.sign(track[point + 1][stop.axis] - track[point][stop.axis]) : 1
  for (let offset = 1; offset < stops.length; offset++) {
    const next = stops[(i + offset) % stops.length].id
    if (next !== stop.id) return { direction, next: network.stops[next] }
  }
  return { direction, next: undefined }
}

export function metroWaitingHint(stop: MetroStop, network: MetroNetwork, returning: boolean) {
  const { next } = metroDeparture(stop, network, returning)
  const track = stop.oppositeRail ? `Gleis ${returning ? 2 : 1}` : stop.name
  const label = `U${stop.line + 1} · ${track}`
  return next ? `${label} · Nächster Halt ${next.name} · Zug abwarten` : `${label} · Auf den Zug warten`
}

/** Only the doors facing a shared island offer a transfer across the platform. */
export function metroExitHint(stop: MetroStop, stops: readonly MetroStop[], frame: MetroFrame, yaw: number) {
  const prompt = 'R · Aussteigen'
  const lines = metroTransferLines(stop, stops).map(id => `U${id + 1}`)
  if (!lines.length) return prompt
  const sides = metroExitSides(stop, frame, yaw)
  if (lines.length === 1 && sides.length === 2) {
    return sides[0] < 0 ? `${prompt} · ${lines[0]} direkt gegenüber` : `${prompt} · Für ${lines[0]} umdrehen`
  }
  return `${prompt} · Umstieg ${lines.join(', ')}`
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
