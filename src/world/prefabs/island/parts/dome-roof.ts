import type { PrefabBuilder } from '../prefab-builder'

interface DomeRoof {
  radius: number
  rise: number
  surface: number
  rib: number
  weathering?: { block: number; sample: (x: number, z: number) => boolean }
}

/** Span a hollow circular room with continuous stepped courses and visible ribs. */
export function domeRoof(p: PrefabBuilder, { radius, rise, surface, rib, weathering }: DomeRoof) {
  const heightAt = (x: number, z: number) => {
    const distance = (x * x + z * z) / (radius * radius)
    return Math.floor(rise * Math.sqrt(Math.max(0, 1 - distance)))
  }
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (x * x + z * z > radius * radius) continue
    const top = heightAt(x, z)
    const bottom = Math.min(top, heightAt(Math.abs(x) + 1, z), heightAt(x, Math.abs(z) + 1))
    const block = x === 0 || z === 0 ? rib : weathering?.sample(x, z) ? weathering.block : surface
    p.box(x, bottom, z, x, top, z, block)
  }
}
