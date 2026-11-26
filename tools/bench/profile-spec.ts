import { readGraphics } from '../../src/render/graphics-quality'
import type { GraphicsSettings } from '../../src/render/graphics-quality'

export const BENCH_QUALITIES = ['reduced', 'normal', 'ultra', 'cinema', 'insane'] as const

export interface BenchProfile {
  /** The spec as written, used as the profile's name in reports and comparisons. */
  name: string
  graphics: Partial<GraphicsSettings>
}

/** Read `true`/`false` as booleans and numbers as numbers, like the stored preferences. */
function settingValue(text: string): unknown {
  if (text === 'true' || text === 'false') return text === 'true'
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : text
}

/**
 * Parse a benchmark profile such as `cinema` or `cinema+bloom=off+weatherQuality=normal`: a graphics profile,
 * optionally followed by single settings that override it. Unknown keys or values are refused.
 */
export function parseProfile(spec: string): BenchProfile {
  const [quality, ...overrides] = spec.split('+').map(part => part.trim())
  if (!(BENCH_QUALITIES as readonly string[]).includes(quality)) {
    throw new Error(`Profil „${spec}“: erlaubt sind ${BENCH_QUALITIES.join(', ')}.`)
  }
  const graphics: Record<string, unknown> = { quality }
  for (const override of overrides) {
    const [key, text] = override.split('=')
    const value = text === undefined ? undefined : settingValue(text)
    const read = readGraphics({ [key]: value }) as unknown as Record<string, unknown>
    if (!(key in read) || String(read[key]) !== text) throw new Error(`Profil „${spec}“: ${override} ist keine gültige Einstellung.`)
    graphics[key] = read[key]
  }
  return { name: spec, graphics: graphics as Partial<GraphicsSettings> }
}
