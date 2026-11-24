import { chunkOf } from '../src/world/grid'
import { alpineRangeIds } from '../src/world/alpine-ranges'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

/** Inspect the whole silhouette and the drop from the high terrain to the coast. */
export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'alpen', ['alpen', 'koenigsgipfel', 'kreidebruch', 'tafelkrone'] as const)
  const shape = parameters.choice('form', 'wild', ['wild', 'atoll', 'elbow', 'archipelago'] as const)
  const reference = parameters.choice('vorbild', 'auto', ['auto', ...alpineRangeIds])
  const light = parameters.choice('licht', 'standard', ['standard', 'vergleich'] as const)
  const image = parameters.choice('bild', 'standard', ['standard', 'vergleich'] as const)
  const seed = reference === 'auto' ? `${biome}:Hochgrat` : `${biome}:${reference}`
  const width = 768
  const terrain = new Terrain(seed, undefined, width, shape)
  let peak = { x: 0, z: 0, y: 0 }
  for (let z = -width / 2; z < width / 2; z += 6) {
    for (let x = -width / 2; x < width / 2; x += 6) {
      const y = terrain.surface(x, z)
      if (y > peak.y) peak = { x, z, y }
    }
  }
  const cx = chunkOf(peak.x), cz = chunkOf(peak.z)
  const approach = [...terrain.mountainAscents].sort((a, b) => b.summit - a.summit)[0]
  const views: SceneView[] = [
    { name: 'panorama', eye: [310, peak.y + 115, 360], target: [0, peak.y * .55, 0], time: 144, meshStage: 'overview' },
    { name: 'blick-vom-gipfel', eye: [peak.x + .5, peak.y + 9, peak.z + .5],
      target: [0, 40, 0], time: 144, meshStage: 'surface' },
  ]
  if (approach) {
    const [fx, fz] = approach.points[0], [px, pz] = approach.points.at(-1)!
    const dx = px - fx, dz = pz - fz
    const gain = approach.summit - approach.foot
    const x = fx - dx * .16 + dz * .12, z = fz - dz * .16 - dx * .12
    const y = Math.max(terrain.surface(x, z) + 65, approach.foot + gain * .86)
    views.push({ name: 'aufstiegsseite', eye: [x, y, z],
      target: [fx + dx * .62, approach.foot + gain * .53, fz + dz * .62], time: 127, meshStage: 'overview' })
  }
  if (light === 'vergleich') {
    const view = { ...views[0], time: 32, weatherTime: 78 }
    const summit = { ...views[1], time: view.time, weatherTime: view.weatherTime }
    views.push({ ...view, name: 'sonnenschatten-standard' },
      { ...view, name: 'sonnenschatten-raytracing', graphics: { rayTracing: true } },
      { ...summit, name: 'gipfel-ultra', graphics: { quality: 'ultra', rayTracing: true, textureFilter: 16, textureQuality: 'detail1024' } },
      { ...summit, name: 'gipfel-klassisch', graphics: { shader: 'classic' } })
  }
  if (image === 'vergleich') {
    const view = { ...views[1], time: 32, weatherTime: 78 }
    views.push({ ...view, name: 'bild-filmisch', graphics: { antialiasing: 'off' } },
      { ...view, name: 'bild-fxaa', graphics: { antialiasing: 'fxaa' } },
      { ...view, name: 'bild-natuerlich', graphics: { antialiasing: 'fxaa', imageLook: 'natural' } },
      { ...view, name: 'bild-neutral', graphics: { antialiasing: 'fxaa', imageLook: 'neutral' } })
  }
  return {
    island: { seed, width, shape, biome }, lod: 'high', chunks: { x: [cx - 1, cx + 1], z: [cz - 1, cz + 1] },
    views,
    build: () => ({ gipfel: peak.y, aufstiege: terrain.mountainAscents.length, anstiegBis: approach ? Math.floor(approach.summit) : 0,
      ...(terrain.alpineRange ? { gebirgsform: terrain.alpineRange } : {}) }),
  }
})
