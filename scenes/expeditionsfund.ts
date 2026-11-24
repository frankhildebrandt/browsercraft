import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene, type SceneView } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'kupferarkaden', ['kupferarkaden', 'flutgarten', 'daemmerhain', 'sonnengeoden', 'wurzelwildnis', 'nordwerk', 'sporendelta'] as const)
  const canopy = biome === 'wurzelwildnis'
  const boardwalk = biome === 'sporendelta'
  const find = { kupferarkaden: Block.Sunlens, flutgarten: Block.DriftPearl, daemmerhain: Block.ChartPlinth,
    sonnengeoden: Block.Sunlens, wurzelwildnis: Block.GlowfigBough, nordwerk: Block.RimeveinPillar, sporendelta: Block.SporeLantern }[biome]
  const index = canopy ? parameters.integer('seed', 7, 0, 32) : biome === 'daemmerhain' ? 3 : 0
  const island = { seed: `${biome}:Expedition ${index}~reich`, biome, width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, biome)
  const landmark = terrain.prefabs.find(p => islandPrefabCatalog.regionalFor(biome).includes(p.design))!
  const { x, y, z } = landmark
  const center = ([wx, wy, wz]: Vec3): Vec3 => [wx + .5, wy, wz + .5]
  const cx = chunkOf(x), cz = chunkOf(z)
  const reservoir = biome === 'nordwerk'
  const diving = biome === 'flutgarten'
  const overview = reservoir || canopy || boardwalk
  const [eyeX, , eyeZ] = landmark.world(overview ? -17 : diving ? -7 : -8, 0, overview ? 23 : diving ? 10 : 13)
  const eye: Vec3 = [eyeX + .5, diving ? y + 7 : Math.max(y + (overview ? 15 : 5), terrain.surface(eyeX, eyeZ) + 4), eyeZ + .5]
  const twilight = biome === 'daemmerhain'
  const time = twilight ? 342 : 119
  const views: SceneView[] = [{ name: biome, eye, target: [x + .5, overview ? (y + landmark.topY) / 2 : y + 2, z + .5], time, weather: 'clear' }]
  const opening = reservoir ? parameters.choice('schieber', 'offen', ['offen', 'geschlossen']) : undefined
  const depth = Number(landmark.configuration.get('Stollentiefe'))
  const sluiceX = Number(landmark.configuration.get('Schieberachse'))
  if (opening) {
    views.push({ ...views[0], name: 'maschinenraum', eye: center(landmark.world(sluiceX, -depth + 2.85, 1)),
      target: center(landmark.world(sluiceX, -depth + .35, -2)) })
  }
  if (canopy) {
    const first = Number(landmark.configuration.get('Einstiegshöhe'))
    const top = Number(landmark.configuration.get('Kronenhöhe'))
    const route = landmark.configuration.get('Brückenlauf')
    const side = route === 'Zickzack links' ? -1 : route === 'Zickzack rechts' ? 1 : 0
    views.push({ ...views[0], name: 'kronenpfad', eye: center(landmark.world(0, first + 2.75, landmark.length - 2)),
      target: center(landmark.world(side * 2, top + 1, -3)) })
  }
  if (boardwalk) {
    const deck = Number(landmark.configuration.get('Steghöhe'))
    views.push({ ...views[0], name: 'pilzgarten', time: 238, eye: center(landmark.world(2, deck + 2.55, 3)),
      target: center(landmark.world(7, deck + 1.6, 3)) })
  }
  return {
    island, detailDistance: 6,
    chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { fundVoxel: true, getaucht: diving, ...(opening && { wasserImAblauf: opening === 'offen' }),
      ...((canopy || boardwalk) && { fundkiste: true }), ...(canopy && { treppenStabil: true }) },
    build(scene) {
      const { world } = scene
      if (opening === 'offen') world.set(...landmark.world(sluiceX, -depth, -3), Block.Air)
      scene.advance(60)
      const variants = Array.from(landmark.configuration, ([feature, value]) => `${feature} ${value}`).join(' · ')
      const voxels = [...landmark.overview()]
      return { fundort: landmark.design.name, varianten: variants,
        fundVoxel: voxels.some(([cell, id]) => id === find && world.baseAt(...cell) === id),
        getaucht: world.submerged(...eye), fundorte: terrain.prefabs.length,
        ...(opening && { wasserImAblauf: waterStrength(world.voxelAt(...landmark.world(sluiceX, -depth, -2))) > 0 }),
        ...((canopy || boardwalk) && { fundkiste: landmark.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)) }),
        ...(canopy && { treppenStabil: voxels.filter(([, id]) => id >= Block.OakStairs && id < Block.OakStairs + 4)
            .every(([cell, id]) => world.baseAt(...cell) === id) }) }
    },
    views,
  }
})
