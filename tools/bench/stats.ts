export interface Summary { mean: number; p50: number; p95: number; p99: number; max: number }
export interface ProfileResult { profile: string; frame: Summary; cpu: Summary }
export interface ComparedMetric { profile: string; metric: 'frame' | 'cpu'; mean: number; p50: number; p95: number; p99: number }

const round = (value: number) => Math.round(value * 100) / 100

/** Pick the nearest-rank percentile from ascending samples. */
function percentile(sorted: readonly number[], share: number) {
  return sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)]
}

/** Summarize frame times in milliseconds with their slow tail. */
export function summarize(samples: readonly number[]): Summary {
  if (!samples.length) throw new Error('Für eine Auswertung fehlen Messwerte.')
  const sorted = [...samples].sort((a, b) => a - b)
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length
  return { mean: round(mean), p50: round(percentile(sorted, .5)), p95: round(percentile(sorted, .95)),
    p99: round(percentile(sorted, .99)), max: round(sorted.at(-1)!) }
}

function change(before: number, after: number) {
  return before === 0 ? 0 : Math.round((after - before) / before * 1000) / 10
}

/** Relative change in percent for every profile both runs measured; negative values are faster. */
export function compareRuns(before: { profiles: readonly ProfileResult[] }, after: { profiles: readonly ProfileResult[] }) {
  return before.profiles.flatMap(old => {
    const current = after.profiles.find(entry => entry.profile === old.profile)
    if (!current) return []
    return (['frame', 'cpu'] as const).map((metric): ComparedMetric => ({ profile: old.profile, metric,
      mean: change(old[metric].mean, current[metric].mean), p50: change(old[metric].p50, current[metric].p50), p95: change(old[metric].p95, current[metric].p95),
      p99: change(old[metric].p99, current[metric].p99) }))
  })
}

/** Sum renderer phase timings over frames and report their mean per frame in milliseconds. */
export class PhaseTotals {
  private readonly totals = new Map<string, number>()
  private frames = 0

  add(times: Readonly<Record<string, number>>) {
    this.frames++
    for (const [phase, ms] of Object.entries(times)) this.totals.set(phase, (this.totals.get(phase) ?? 0) + ms)
  }

  means() {
    return Object.fromEntries(Array.from(this.totals, ([phase, total]) => [phase, round(total / this.frames)]))
  }
}
