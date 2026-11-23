import { Block } from './block-ids'
import { hashAt } from './noise'

export const URBAN_CORE = 44
const GRID = 16
const roadDistance = (n: number) => Math.abs(n - Math.round(n / GRID) * GRID)

export function urbanSurface(x: number, z: number) {
  const distance = Math.min(roadDistance(x), roadDistance(z))
  if (distance < 2) return Block.Asphalt
  if (distance <= 3) return Block.Concrete
  return Block.Brick
}

/** Derive a ruined building from the city grid so chunk seams never cut its design. */
export function urbanStructure(x: number, z: number, seed: number): readonly number[] {
  const gx = Math.floor(x / GRID)
  const gz = Math.floor(z / GRID)
  const centerX = gx * GRID + 8
  const centerZ = gz * GRID + 8
  const lx = x - centerX
  const lz = z - centerZ
  const distance = Math.hypot(centerX, centerZ)
  if (distance < 15 || distance > URBAN_CORE - 8) return []
  const style = hashAt(gx, 0, gz, seed)
  const width = 3 + Math.floor(style * 3)
  const depth = 3 + Math.floor(hashAt(gx, 6, gz, seed) * 4)
  if (Math.abs(lx) > width || Math.abs(lz) > depth) return []
  const wall = Math.abs(lx) === width || Math.abs(lz) === depth
  const entrance = lz === depth && Math.abs(lx) <= 1
  if (!wall) return []
  const height = 3 + Math.floor(style * 19)
  const erosion = Math.floor(hashAt(x, 2, z, seed) * 3)
  const layers: number[] = []
  for (let level = 1; level <= height - erosion; level++) {
    if ((entrance && level <= 2) || (level >= 5 && level % 5 <= 1 && (lx + lz) % 3 === 0)) layers.push(Block.Air)
    else layers.push(level === 1 || level === 4 || level === 7 ? Block.Concrete : Block.Brick)
  }
  return layers
}
