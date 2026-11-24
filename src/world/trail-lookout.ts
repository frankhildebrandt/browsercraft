import type { IslandBiome } from './biomes'
import type { TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import { hashAt } from './noise'

export function lookoutName(biome: IslandBiome) {
  switch (biome) {
    case 'frostfjord': case 'windklamm': return 'Fjordblick'
    case 'alpen': case 'reifgrat': case 'koenigsgipfel': return 'Bergblick'
    case 'wueste': case 'gipsduenen': case 'salzpfanne': return 'Dünenblick'
    case 'sumpf': case 'leuchtmoor': case 'schlamm': return 'Blick ins Moor'
    case 'vulkan': case 'rotbruch': case 'basaltwueste': return 'Felswarte'
    default: return 'Inselblick'
  }
}

/** Pick a raised walkable viewpoint within a short hiking distance of the dock. */
export function lookoutSites([x, y, z]: Vec3, ground: TrailGround, seed: number) {
  const sites: { at: Vec3; score: number }[] = []
  for (const dz of [-18, -34, -56, -82, -110]) for (const dx of [0, -12, 12, -26, 26, -45, 45]) {
    const at = ground(x + dx, z + dz)
    if (!at) continue
    const [px, py, pz] = at
    const relief = Math.max(...[[px - 2, pz], [px + 2, pz], [px, pz - 2], [px, pz + 2]].map(([sx, sz]) =>
      Math.abs((ground(sx, sz)?.[1] ?? py - 8) - py)))
    if (relief > 5) continue
    const score = Math.min(24, py - y) * .8 - Math.hypot(dx, dz) * .13 - relief * 1.5 + hashAt(px, 1502, pz, seed) * 9
    sites.push({ at, score })
  }
  return sites.sort((a, b) => b.score - a.score).slice(0, 8).map(({ at }) => at)
}
