import type { PrefabBuilder } from '../../prefab-builder'

type Box = PrefabBuilder['box']

export function gable(p: { box: Box }, x: number, z: number, width: number, depth: number, base: number, roof: number, rise = 8) {
  const courses = Math.max(4, Math.min(rise, Math.floor((Math.min(width, depth) - 1) / 2)))
  for (let course = 0; course < courses; course++) {
    p.box(x + course, base + course, z, x + width - course, base + course, z + depth, roof)
  }
}

export function cone(p: { box: Box }, x: number, z: number, radius: number, base: number, roof: number) {
  for (let course = 0; course <= radius; course++) {
    const reach = radius - course
    p.box(x - reach, base + course, z - reach, x + reach, base + course, z + reach, roof)
  }
}
