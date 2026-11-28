const FRAME_GAP_MS = 35
const CPU_DRAW_MS = 28
const MAX_ENTRIES = 120

const phases = ['Chunks', 'Speichern', 'Simulation', 'Vorbereitung', 'Renderer'] as const
type Phase = typeof phases[number]

interface Entry { at: number; lastAt: number; type: string; group: string; text: string; duration: number; count: number }

function safeMessage(reason: unknown) {
  const message = reason instanceof Error ? `${reason.name}: ${reason.message}` : typeof reason === 'string' ? reason : 'Unbekannter Fehler'
  return message.replace(/\b(?:https?|wss?|file):\/\/[^\s)]+/gi, '[Adresse]')
    .replace(/(?:\/Users\/|\/home\/|[A-Z]:\\Users\\)[^\s)]+/gi, '[Pfad]')
    .replace(/\s+/g, ' ').slice(0, 240)
}

/** Record samples locally without collecting account, world or network payloads. */
export class GameDiagnostics {
  private readonly entries: Entry[] = []
  private readonly phases = new Float64Array(phases.length)
  private state?: string
  private started = 0
  private lastMark = 0
  private cpu = 0
  private finished = 0
  private peakGap = 0
  private peakCpu = 0

  constructor(private readonly scene: () => string) {}

  begin(state: string, gap: number, now = performance.now(), frameTime?: number) {
    if (this.state) this.peakGap = Math.max(this.peakGap, gap)
    if (this.state && (gap >= FRAME_GAP_MS || this.cpu >= CPU_DRAW_MS)) {
      const parts = phases.flatMap((phase, index) => this.phases[index] >= 1 ? [`${phase} ${Math.round(this.phases[index])} ms`] : [])
      const detail = parts.length ? ` | ${parts.join(', ')}` : ''
      const wait = this.finished && now - this.finished >= FRAME_GAP_MS ? ` · seit Frame-Ende ${Math.round(now - this.finished)} ms` : ''
      const callback = frameTime !== undefined && now - frameTime >= FRAME_GAP_MS ? ` · rAF-Aufruf +${Math.round(now - frameTime)} ms` : ''
      this.add('Frame', `${this.state} | Abstand ${Math.round(gap)} ms | Frame-CPU ${Math.round(this.cpu)} ms${wait}${callback}${detail} | ${this.scene()}`,
        Math.max(gap, this.cpu), now, this.state)
    }
    this.state = state
    this.started = this.lastMark = now
    this.phases.fill(0)
  }

  mark(phase: Phase, now = performance.now()) {
    this.phases[phases.indexOf(phase)] += now - this.lastMark
    this.lastMark = now
  }

  done(now = performance.now()) {
    this.finished = now
    this.cpu = now - this.started
    this.peakCpu = Math.max(this.peakCpu, this.cpu)
  }
  breakFrameSequence() { this.state = undefined }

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
