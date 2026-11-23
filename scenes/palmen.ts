import { palmTip } from '../src/world/palm-shape'
import { Terrain } from '../src/world/terrain'
import { trunkHeight } from '../src/world/tree-crowns'
import type { TreeAnchor } from '../src/world/tree-crowns'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'Suedsee:Palmenwind', biome: 'suedsee', width: 256, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const palms: TreeAnchor[] = []
  terrain.visitTrees(-10, -10, 10, 10, tree => palms.push(tree))
  return {
    island, chunks: { x: [-2, 2], z: [-2, 2] },
    expected: { verwurzeltePalmen: 4 },
    build(scene) {
      scene.advance(240)
      const verwurzeltePalmen = palms.filter(tree => {
        const [dx, dz] = palmTip(tree)
        const top = tree.y + trunkHeight('palm', tree.height)
        return scene.world.read(tree.x, tree.y + 1, tree.z) === tree.log &&
          scene.world.read(tree.x + dx, top + 1, tree.z + dz) === tree.leaves
      }).length
      return { verwurzeltePalmen }
    },
    views: [
      { name: 'palmenhain', eye: [1, 42.5, 16], target: [1, 41, 2], time: 94, weather: 'clear' },
      { name: 'gebogene-staemme', eye: [-14, 45, 11], target: [0, 41, 4], time: 125, weather: 'clouds' },
    ],
  }
})
