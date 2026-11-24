import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene, type SceneView } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'kupferarkaden', ['kupferarkaden', 'flutgarten', 'daemmerhain', 'sonnengeoden', 'wurzelwildnis', 'nordwerk'] as const)
  const find = { kupferarkaden: Block.Sunlens, flutgarten: Block.DriftPearl, daemmerhain: Block.ChartPlinth,
    sonnengeoden: Block.Sunlens, wurzelwildnis: Block.GlowfigBough, nordwerk: Block.RimeveinPillar }[biome]
  const index = biome === 'daemmerhain' ? 3 : 0
  const island = { seed: `${biome}:Expedition ${index}~reich`, biome, width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, biome)
  const landmark = terrain.prefabs.find(p => islandPrefabCatalog.regionalFor(biome).includes(p.design))!
  const { x, y, z } = landmark
  const cx = chunkOf(x), cz = chunkOf(z)
  const reservoir = biome === 'nordwerk'
  const diving = biome === 'flutgarten'
  const [eyeX, , eyeZ] = landmark.world(reservoir ? -17 : diving ? -7 : -8, 0, reservoir ? 23 : diving ? 10 : 13)
  const eye: Vec3 = [eyeX + .5, diving ? y + 7 : Math.max(y + (reservoir ? 15 : 5), terrain.surface(eyeX, eyeZ) + 4), eyeZ + .5]
  const twilight = biome === 'daemmerhain'
  const time = twilight ? 342 : 119
  const views: SceneView[] = [{ name: biome, eye, target: [x + .5, reservoir ? (y + landmark.topY) / 2 : y + 2, z + .5], time, weather: 'clear' }]
  const opening = reservoir ? parameters.choice('schieber', 'offen', ['offen', 'geschlossen']) : undefined
  const depth = Number(landmark.configuration.get('Stollentiefe'))
  const sluiceX = Number(landmark.configuration.get('Schieberachse'))
  if (opening) {
    const center = ([wx, wy, wz]: Vec3): Vec3 => [wx + .5, wy, wz + .5]
    views.push({ ...views[0], name: 'maschinenraum', eye: center(landmark.world(sluiceX, -depth + 2.85, 1)),
      target: center(landmark.world(sluiceX, -depth + .35, -2)) })
  }
  return {
    island, detailDistance: 6,
    chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { fundVoxel: true, getaucht: diving, ...(opening && { wasserImAblauf: opening === 'offen' }) },
    build(scene) {
      const { world } = scene
      if (opening === 'offen') world.set(...landmark.world(sluiceX, -depth, -3), Block.Air)
      scene.advance(60)
      const variants = Array.from(landmark.configuration, ([feature, value]) => `${feature} ${value}`).join(' · ')
      return { fundort: landmark.design.name, varianten: variants,
        fundVoxel: [...landmark.overview()].some(([cell, id]) => id === find && world.baseAt(...cell) === id),
        getaucht: world.submerged(...eye), fundorte: terrain.prefabs.length,
        ...(opening && { wasserImAblauf: waterStrength(world.voxelAt(...landmark.world(sluiceX, -depth, -2))) > 0 }) }
    },
    views,
  }
})
