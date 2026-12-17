import { NetworkStats as Traffic } from 'slop3.js/simulation/traffic'
export { utf8Length } from 'slop3.js/simulation/traffic'

export class NetworkStats extends Traffic {
  summary(now = performance.now()) {
    const { latencyMs, rate, total } = this.sample(now)
    const ping = latencyMs !== undefined ? `${Math.round(latencyMs)} ms` : '—'
    return `Ping ${ping} · ↑ ${formatRate(rate.sent)} (${formatTotal(total.sent)}) · ↓ ${formatRate(rate.received)} (${formatTotal(total.received)})`
  }
}

function formatRate(bytes: number) { return `${(bytes / 1024).toFixed(1)} KiB/s` }

function formatTotal(bytes: number) {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MiB` : `${(bytes / 1024).toFixed(1)} KiB`
}
