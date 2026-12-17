import { FrameTimes } from 'slop3.js/render/frame-times'

const FRAME_GAP_MS = 35
const CPU_DRAW_MS = 28
const MAX_ENTRIES = 120

const phases = ['Chunks', 'Speichern', 'Simulation', 'Vorbereitung', 'Renderer'] as const

interface Entry { at: number; lastAt: number; type: string; group: string; text: string; duration: number; count: number }

function safeMessage(reason: unknown) {
  const message = reason instanceof Error ? `${reason.name}: ${reason.message}` : typeof reason === 'string' ? reason : 'Unbekannter Fehler'
  return message.replace(/\b(?:https?|wss?|file):\/\/[^\s)]+/gi, '[Adresse]')
    .replace(/(?:\/Users\/|\/home\/|[A-Z]:\\Users\\)[^\s)]+/gi, '[Pfad]')
    .replace(/\s+/g, ' ').slice(0, 240)
}

/** Record samples locally without collecting account, world or network payloads. */
export class GameDiagnostics extends FrameTimes<typeof phases[number]> {
  private readonly entries: Entry[] = []

  constructor(private readonly scene: () => string) {
    super(phases, FRAME_GAP_MS, CPU_DRAW_MS)
  }

  override begin(state: string, gap: number, now = performance.now(), frameTime?: number) {
    const sample = super.begin(state, gap, now, frameTime)
    if (!sample) return
    const { phases: costs, cpu, idle, delay } = sample
    const parts = phases.flatMap((phase, index) => costs[index] >= 1 ? [`${phase} ${Math.round(costs[index])} ms`] : [])
    const detail = parts.length ? ` | ${parts.join(', ')}` : ''
    const wait = idle >= FRAME_GAP_MS ? ` · seit Frame-Ende ${Math.round(idle)} ms` : ''
    const callback = delay >= FRAME_GAP_MS ? ` · rAF-Aufruf +${Math.round(delay)} ms` : ''
    this.add('Frame', `${sample.state} | Abstand ${Math.round(gap)} ms | Frame-CPU ${Math.round(cpu)} ms${wait}${callback}${detail} | ${this.scene()}`,
      Math.max(gap, cpu), now, sample.state)
    return sample
  }

  error(source: string, reason: unknown) {
    const message = safeMessage(reason)
    this.add(`Fehler · ${source}`, message, 0)
  }

  task(source: string, duration: number, now = performance.now()) {
    if (duration >= CPU_DRAW_MS) this.add(source, `${Math.round(duration)} ms`, duration, now)
  }

  text(context: string) {
    const log = this.entries.map(({ at, type, text, count }) =>
      `+${(at / 1000).toFixed(2)} s | ${type} | ${text}${count > 1 ? ` (${count}×)` : ''}`)
    const peak = this.peakGap || this.peakCpu ? [`Spitzen im Tab: Abstand ${Math.round(this.peakGap)} ms · Frame-CPU ${Math.round(this.peakCpu)} ms`] : []
    return ['Browsercraft · Diagnose', context, ...peak, ...(log.length ? log : ['Bisher keine langsamen Frames oder Fehler erfasst.'])].join('\n')
  }

  private add(type: string, text: string, duration: number, now = performance.now(), group = type) {
    const last = this.entries.at(-1)
    if (last?.type === type && last.group === group && now - last.lastAt < 350 && (duration > 0 || text === last.text)) {
      last.count++
      last.lastAt = now
      if (duration > last.duration) Object.assign(last, { at: now, duration, text })
      return
    }
    if (this.entries.length === MAX_ENTRIES) this.entries.shift()
    this.entries.push({ at: now, lastAt: now, type, group, text, duration, count: 1 })
  }
}
