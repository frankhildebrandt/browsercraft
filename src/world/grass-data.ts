import { hashAt, noise } from './noise'

const BLADES_PER_CELL = 8

export function growGrass(vertices: number[], x: number, y: number, z: number, wx: number, wz: number) {
  const patch = noise(wx / 5, wz / 5, 5641)
  const count = patch > .36 ? BLADES_PER_CELL : 3
  for (let blade = 0; blade < count; blade++) {
    const tuft = Math.floor(blade / 2)
    const rootX = hashAt(wx, y + tuft * 47, wz, 643)
    const rootZ = hashAt(wx, y + tuft * 47, wz, 892)
    const sx = hashAt(wx, y + blade * 101, wz, 315)
    const sz = hashAt(wx, y + blade * 101, wz, 890)
    const size = hashAt(wx, y + blade * 101, wz, 238)
    const angle = hashAt(wx, y + blade * 101, wz, 541) * Math.PI * 2
    const height = .13 + size * (.17 + patch * .22)
    vertices.push(x + .16 + rootX * .68 + (sx - .5) * .18, y + 1.004,
      z + .16 + rootZ * .68 + (sz - .5) * .18, height, angle, .011 + size * .015)
  }
}
