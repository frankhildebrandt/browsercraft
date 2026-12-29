import { hashAt, seedHash } from '../../noise'

/** What the dice of one placed prefab depend on: its anchor and the seed of its design on this island. */
export interface PrefabOrigin { readonly x: number; readonly y: number; readonly z: number; readonly seed: number }

/** A repeatable number in [0, 1) for a tagged decision of a prefab, optionally at a local column. */
export function prefabRoll({ x, y, z, seed }: PrefabOrigin, tag: number, dx = 0, dz = 0) {
  return hashAt(x + dx, y + tag, z + dz, seed)
}

/** The option a prefab takes for a named feature, independent of its other choices. */
export function prefabChoice<const Style>({ x, y, z, seed }: PrefabOrigin, feature: string, options: readonly [Style, ...Style[]]): Style {
  return options[Math.floor(hashAt(x, y, z, seed ^ seedHash(feature)) * options.length)]
}
