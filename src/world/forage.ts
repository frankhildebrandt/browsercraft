import { Block } from './block-ids'
import type { IslandBiome } from './biomes'
import { hashAt, noise } from './noise'
import { WATERLINE } from './ocean'

const GRID = 6
const STARTER_PATCHES = [[5, 5], [-5, 7], [6, -6], [-7, -6]]

/** Scatter one stable candidate per grid cell, with a few plants near the start. */
export function forageSpot(x: number, z: number, y: number, ground: number, biome: IslandBiome, seed: number) {
  if (y <= WATERLINE || ground === Block.Ice || ground === Block.Emberstone ||
    ground === Block.Asphalt || ground === Block.Concrete || ground === Block.Lava) return false
  if (STARTER_PATCHES.some(([px, pz]) => px === x && pz === z)) return true
  if (Math.hypot(x, z) < 5 || (biome === 'alpen' && ground !== Block.AlpineTurf)) return false
  const gx = Math.floor(x / GRID), gz = Math.floor(z / GRID)
  if (x !== gx * GRID + Math.floor(hashAt(gx, 194, gz, seed) * GRID) ||
    z !== gz * GRID + Math.floor(hashAt(gx, 197, gz, seed) * GRID)) return false
  const moisture = noise(x / 20, z / 20, seed + 29)
  const chance = biome === 'grauweite' ? ground === Block.SpringLoam ? .60 : .18 : biome === 'rotbruch' ? .19 : biome === 'wueste' || biome === 'vulkan' || biome === 'winterlande' ? .3 : .52
  return hashAt(gx, 207, gz, seed) < chance * (.65 + moisture * .6)
}
