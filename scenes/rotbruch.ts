import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const view = parameters.choice('ansicht', 'brandschlucht', ['brandschlucht', 'schlackenfeste', 'gruenglas', 'rippenfeld', 'aschesturm'] as const)
  const weather = parameters.choice('wetter', view === 'aschesturm' ? 'dryStorm' : 'clear', ['clear', 'dust', 'ashfall', 'dryStorm'] as const)
  const island = { seed: 'rotbruch:Schlackentor 5~reich', biome: 'rotbruch', shape: 'oval', width: 1024 } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const rift = terrain.rift!
  const allSites = terrain.prefabs.filter(p => p.design.id.startsWith('rift-'))
  const family = { brandschlucht: 'rift-crossing', schlackenfeste: 'rift-fort', gruenglas: 'rift-kilns', rippenfeld: 'rift-quarry', aschesturm: 'rift-crossing' }[view]
  const place = allSites.find(p => p.design.family === family)!
  const detail = { brandschlucht: Block.ScorchedKeystone, schlackenfeste: Block.SlagBrick,
    gruenglas: Block.SulfurGlass, rippenfeld: Block.FossilRib, aschesturm: Block.ScorchedKeystone }[view]
  const panorama = view === 'brandschlucht'
  const night = view === 'gruenglas'
  const storm = view === 'aschesturm'
  const quarry = view === 'rippenfeld'
  const digDepth = Number(place.configuration.get('Grabungstiefe'))
  const [sideX, , sideZ] = panorama ? place.world(-85, 0, 27) : storm ? place.world(-19, 0, 1) : place.world(-15, 0, 25)
  const rise = storm ? rift.lavaY + 5 : place.y + (panorama ? 35 : night ? 6 : quarry ? 20 : 12)
  const eye: Vec3 = [sideX + .5, Math.max(rise, terrain.surface(sideX, sideZ) + (storm ? 3 : 8)), sideZ + .5]
  const target: Vec3 = [place.x + .5, storm ? rift.lavaY + 13 : place.y + (panorama || quarry ? -3 : view === 'schlackenfeste' ? 5 : 2), place.z + .5]
  const views: SceneView[] = [{ name: view, eye, target, time: night ? 325 : 142, weather,
    sky: night ? 'emberNight' : 'sulfurSky', effect: 'embers', meshStage: panorama ? 'surface' : 'complete' }]
  if (quarry) {
    const centered = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
    views.push({ ...views[0], name: 'ausgrabung', eye: centered(place.world(0, -digDepth + 2.25, 4)),
      target: centered(place.world(Number(place.configuration.get('Stollenachse')), -digDepth + 1, -place.length + 3)) })
  }
  const radius = panorama ? 10 : 5
  const cx = chunkOf(place.x), cz = chunkOf(place.z)
  return {
    island, lod: panorama ? 'high' : 'standard', detailDistance: panorama ? 13 : 7,
    chunks: { x: [cx - radius, cx + radius], z: [cz - radius, cz + radius] },
    expected: { fundortErzeugt: true, heisseSpalte: true, regionaleFundorte: 5 },
    build(scene) {
      if (!panorama) scene.advance(45)
      const { world } = scene
      const channel = allSites.find(p => p.design.family === 'rift-crossing')!
      const lava = terrain.generate(chunkOf(channel.x), chunkOf(channel.z))
      return { fundortErzeugt: quarry ? world.baseAt(...place.world(3, -digDepth, 0)) === Block.FossilRib :
        [...place.overview()].some(([cell, id]) => id === detail && world.baseAt(...cell) === id),
        heisseSpalte: lava.includes(Block.Lava), regionaleFundorte: allSites.length,
        name: place.design.name, lavaHoehe: rift.lavaY, brueckenlaenge: channel.fit!.halfLength * 2 + 1 }
    },
    views,
  }
})
