import type { FireSource } from '../game/fire'
import type { Vec3 } from '../world/grid'

export const isFlame = (kind: FireSource['kind']) => kind === 'burning' || kind === 'campfire' || kind === 'torch'

export function lightPosition({ cell: [x, y, z], light, height, flame }: FireSource): Vec3 {
  if (flame) return [x + flame[0], y + flame[1] + (light.flameOffset ?? 0), z + flame[2]]
  return [x + .5, y + (height ?? light.height), z + .5]
}

/**
 * Spread the light budget across nearby areas before lighting dense groups. With `spread` off, take the nearest
 * eligible sources: the light field then lights everything farther away, and the point lights stay close.
 */
export function pickLocalLights<T extends FireSource>(nearestFirst: readonly T[], limit: number,
  eligible: (source: T) => boolean = () => true, spread = true): T[] {
  if (!spread) return nearestFirst.filter(eligible).slice(0, limit)
  const result: T[] = []
  const remainder: T[] = []
  const areas = new Set<string>()
  for (const source of nearestFirst) {
    const [x, y, z] = source.cell
    const area = `${Math.floor(x / 12)},${Math.floor(y / 12)},${Math.floor(z / 12)}`
    if (areas.has(area)) remainder.push(source)
    else if (eligible(source)) {
      areas.add(area)
      result.push(source)
      if (result.length === limit) return result
    }
  }
  for (const source of remainder) {
    if (eligible(source)) result.push(source)
    if (result.length === limit) break
  }
  return result
}
