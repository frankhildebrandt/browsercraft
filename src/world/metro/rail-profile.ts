import type { MetroRailProfile } from './network'

const indexes = new WeakMap<MetroRailProfile[], Map<number, MetroRailProfile[]>>()
const bin = (value: number) => Math.floor(value / 64)
const key = (x: number, z: number) => x + z * 1024

/** Index straight track sections with enough overlap for the rounded train corners. */
function profileIndex(profiles: MetroRailProfile[]) {
  let index = indexes.get(profiles)
  if (index) return index
  index = new Map<number, MetroRailProfile[]>()
  for (const profile of profiles) {
    const { from, to } = profile
    for (let z = bin(Math.min(from[1], to[1]) - 4); z <= bin(Math.max(from[1], to[1]) + 4); z++) {
      for (let x = bin(Math.min(from[0], to[0]) - 4); x <= bin(Math.max(from[0], to[0]) + 4); x++) {
        const bucket = key(x, z)
        let entries = index.get(bucket)
        if (!entries) index.set(bucket, entries = [])
        entries.push(profile)
      }
    }
  }
  indexes.set(profiles, index)
  return index
}

export function trackProfile(profiles: MetroRailProfile[], x: number, z: number) {
  const entries = profileIndex(profiles).get(key(bin(x), bin(z)))
  let closest: MetroRailProfile | undefined
  let distance = 5
  for (const profile of entries ?? []) {
    const { from, to } = profile
    const d = Math.max(0, Math.min(from[0], to[0]) - x, x - Math.max(from[0], to[0])) +
      Math.max(0, Math.min(from[1], to[1]) - z, z - Math.max(from[1], to[1]))
    if (d === 0) return profile
    if (d < distance) { closest = profile; distance = d }
  }
  return closest
}

export function profileDistance({ from, to }: MetroRailProfile, x: number, z: number) {
  const axis = from[0] === to[0] ? 1 : 0
  return Math.max(0, Math.min(Math.abs(to[axis] - from[axis]),
    ((axis === 0 ? x : z) - from[axis]) * Math.sign(to[axis] - from[axis])))
}

export function profileHeight(section: MetroRailProfile, distance: number) {
  const { from, to, heights } = section
  const length = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1])
  const sample = distance * (heights.length - 1) / length
  const index = Math.min(heights.length - 2, Math.floor(sample))
  return heights[index] + (sample - index) * (heights[index + 1] - heights[index])
}
