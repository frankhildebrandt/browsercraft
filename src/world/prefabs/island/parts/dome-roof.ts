import type { PrefabBuilder } from '../prefab-builder'

interface DomeRoof {
  radius: number
  rise: number
  surface: number
  rib: number
  weathering?: { block: number; sample: (x: number, z: number) => boolean }
}

/** Resolve the continuous vertical course at one point of a stepped dome. */
export function domeCourse(radius: number, rise: number, x: number, z: number) {
  if (x * x + z * z > radius * radius) return
  const heightAt = (x: number, z: number) =>
    Math.floor(rise * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (radius * radius))))
  const top = heightAt(x, z)
  const bottom = Math.min(top, heightAt(Math.abs(x) + 1, z), heightAt(x, Math.abs(z) + 1))
  return [bottom, top] as const
}

/** Span a hollow circular room with continuous stepped courses and visible ribs. */
export function domeRoof(p: PrefabBuilder, { radius, rise, surface, rib, weathering }: DomeRoof) {
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    const course = domeCourse(radius, rise, x, z)
    if (!course) continue
    const block = x === 0 || z === 0 ? rib : weathering?.sample(x, z) ? weathering.block : surface
    const [bottom, top] = course
    p.box(x, bottom, z, x, top, z, block)
  }
}
