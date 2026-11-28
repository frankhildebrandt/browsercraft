interface BluffTerrain {
  surface(x: number, z: number): number
  waterlineAt(x: number, z: number): number
}

/** Fit both the mesa and its southern approach before building the settlement. */
export function bluffFloor(terrain: BluffTerrain, x: number, z: number) {
  const centre = terrain.surface(x, z)
  const landing = terrain.surface(x, z + 48)
  if (centre <= terrain.waterlineAt(x, z) || landing <= terrain.waterlineAt(x, z + 48)) return
  const floor = Math.max(centre + 3, landing + 2)
  if (floor - landing > 7) return
  for (let dz = -40; dz <= 40; dz += 10) for (let dx = -40; dx <= 40; dx += 10) {
    const height = terrain.surface(x + dx, z + dz)
    if (height > floor + 8 || height < floor - 25) return
  }
  return floor
}
