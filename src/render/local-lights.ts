import type { FireSource } from '../game/fire'

export const lightProfile = {
  torch: { color: 0xffa35a, reach: 18, power: 12, height: .86 },
  campfire: { color: 0xff933e, reach: 24, power: 24, height: .68 },
  burning: { color: 0xff8b37, reach: 24, power: 22, height: 1.38 },
  glow: { color: 0xffd782, reach: 20, power: 16, height: 1.06 },
} satisfies Record<FireSource['kind'], Record<'color' | 'reach' | 'power' | 'height', number>>

/** Spread the light budget across nearby areas before lighting dense groups. */
export function pickLocalLights<T extends FireSource>(nearestFirst: readonly T[], limit: number): T[] {
  const result: T[] = []
  const remainder: T[] = []
  const areas = new Set<string>()
  for (const source of nearestFirst) {
    const [x, y, z] = source.cell
    const area = `${Math.floor(x / 12)},${Math.floor(y / 12)},${Math.floor(z / 12)}`
    if (areas.has(area)) remainder.push(source)
    else {
      areas.add(area)
      result.push(source)
      if (result.length === limit) return result
    }
  }
  return result.concat(remainder.slice(0, limit - result.length))
}
