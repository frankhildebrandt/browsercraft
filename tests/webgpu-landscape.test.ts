import { CanvasTexture, DataTexture, DirectionalLight, Mesh, PerspectiveCamera } from 'three'
import { CubeCamera, NodeFrame, type Node, type WebGPURenderer } from 'three/webgpu'
import { renderGroup } from 'three/tsl'
import { expect, test, vi } from 'vitest'
import { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { AlpineRockPalette } from '../src/render/alpine-rock-palette'
import { DistantTerrain } from '../src/render/distant-terrain'
import { BlockSurfaceDetail } from '../src/render/block-surface-detail'
import { DetailRange } from '../src/render/detail-range'
import { makeAtmosphere } from '../src/render/environment'
import { readGraphics } from '../src/render/graphics-quality'
import { GroundMist } from '../src/render/ground-mist'
import { GroundSnow } from '../src/render/ground-snow'
import { hiresSide } from '../src/render/materials/hires-layout'
import { hiresPixels } from '../src/render/materials/hires-pixels'
import { Precipitation } from '../src/render/precipitation'
import { WaterReflection } from '../src/render/reflection'
import { TerrainLighting } from '../src/render/terrain-lighting'
import { TerrainFog } from '../src/render/terrain-fog'
import { ATLAS_TILES } from '../src/world/atlas-layout'
import { UnderwaterView } from '../src/render/underwater'
import { makeWater } from '../src/render/water'
import { WebGpuLandscape } from '../src/render/webgpu/landscape'
import { WebGpuReflection } from '../src/render/webgpu/reflection'
import { skyMaterial } from '../src/render/webgpu/sky'
import { WebGpuSurface } from '../src/render/webgpu/surface'
import { VoyageFade } from '../src/render/voyage-fade'
import { renderFloat } from 'slop3.js/three/render-uniforms'

/** Inspect the live references used by a TSL graph without compiling it on a GPU. */
function inputs(root: Node) {
  const sources = new Set<unknown>()
  root.traverse(node => {
    if ('value' in node) sources.add(node.value)
    if ('object' in node) sources.add(node.object)
  })
  return sources
}

function buildLandscape() {
  const sun = new DirectionalLight()
  const shadows = new DirectionalShadows(sun)
  const reflection = new WebGpuReflection(new WaterReflection())
  const atlas = { color: new CanvasTexture(), normal: new CanvasTexture(), light: new CanvasTexture() }
  const atmosphere = makeAtmosphere()
  const terrain = new TerrainLighting()
  const precipitation = new Precipitation()
  const { ground } = precipitation
  const underwater = new UnderwaterView()
  const mist = new GroundMist(ground, atmosphere.mistColor)
  const fog = new TerrainFog(atmosphere, underwater, mist)
  const range = new DetailRange()
  const water = makeWater(atmosphere, underwater, mist, terrain, range, fog.uniforms)
  const rock = new AlpineRockPalette(new Uint8Array(ATLAS_TILES ** 2 * 3))
  const snow = new GroundSnow(ground)
  const distant = new DistantTerrain(rock, atlas.color, new VoyageFade(), range, snow, fog)
  const { rayShadows } = distant.ground
  const surface = new WebGpuSurface({
    atmosphere, sky: new Mesh(), water, underwater, precipitation, snow, wetness: { value: 0 },
    rift: { value: 0 }, distant, detail: new BlockSurfaceDetail({ bake: hiresPixels }),
  })
  const landscape = new WebGpuLandscape(atlas, atmosphere, sun, shadows, reflection, terrain, surface)
  const dispose = () => {
    landscape.dispose()
    surface.dispose()
    reflection.dispose()
    shadows.dispose()
    water.dispose()
  }
  return { sun, atlas, landscape, surface, rayShadows, dispose }
}

test('the classic and detailed land share the atlas and sun, only detailed land samples surface normals', () => {
  const { sun, atlas, landscape, dispose } = buildLandscape()
  const release = vi.spyOn(atlas.normal, 'dispose')
  for (const material of [landscape.land, landscape.mappedLand, landscape.detailedLand]) {
    const sources = inputs(material.colorNode!)
    for (const input of [atlas.color, atlas.light, sun.color, sun.shadow.mapSize]) expect(sources.has(input)).toBe(true)
    expect(material.lights).toBe(false)
    expect(sources.has(atlas.normal)).toBe(material !== landscape.land)
  }
  dispose()
  expect(release).not.toHaveBeenCalled()
})

test('normal mapping needs the extended shader only for the selected surface effects', () => {
  const { landscape, surface, dispose } = buildLandscape()
  const standard = readGraphics({})
  surface.configure(standard)
  expect(landscape.pbr).toBe(landscape.mappedLand)
  for (const option of [{ parallax: 'on' }, { environmentLighting: 'on' }, { textureQuality: 'detail256' },
    { textureQuality: 'hires256' }, { textureQuality: 'hires512' }, { textureQuality: 'hires1024' },
    { rayTracing: true }, { quality: 'cinema' }] as const) {
    surface.configure(readGraphics(option))
    expect(landscape.pbr).toBe(landscape.detailedLand)
    surface.configure(standard)
    expect(landscape.pbr).toBe(landscape.mappedLand)
  }
  dispose()
})

test('one uniform tracks a changing value across camera passes without a separate update per object', () => {
  const frame = new NodeFrame()
  let value = .4
  const read = vi.fn(() => value)
  const light = renderFloat(read)
  expect(light.getGroup()).toBe(renderGroup)
  frame.renderId = 1
  frame.updateNode(light)
  frame.updateNode(light)
  expect(light.getUpdateType()).toBe('none')
  expect(read).not.toHaveBeenCalled()
  expect(light.value).toBe(.4)
  value = .8
  frame.renderId++
  frame.updateNode(light)
  expect(light.value).toBe(.8)
})

test('terrain lookup textures need no UV matrix updates per chunk', () => {
  const { landscape, dispose } = buildLandscape()
  const textures = new Set<Node>()
  landscape.detailedLand.colorNode!.traverse(node => {
    if ('isTextureNode' in node && 'updateMatrix' in node) {
      expect(node.updateMatrix).toBe(false)
      textures.add(node)
    }
  })
  expect(textures.size).toBeGreaterThan(5)
  dispose()
})

test('the sky follows the shared wind, clouds, eclipse, lunar phase and changing local events', () => {
  const air = makeAtmosphere()
  const sky = skyMaterial(air, new UnderwaterView())
  const sources = inputs(sky.colorNode!)
  for (const key of ['worldSunDirection', 'daylight', 'cloudiness', 'cloudDrift', 'skyOrigin', 'starLight', 'moonPhase',
    'skyEffect', 'skyStrength', 'skyPriority', 'skyHeading', 'skyRotation', 'skyVariant', 'solarVeil', 'weatherDetail', 'clock'] as const) {
    expect(sources.has(air[key]), key).toBe(true)
  }
  sky.dispose()
})

test('existing surface graphs pick up height and grain maps after they arrive and release only owned textures', () => {
  const { landscape, surface, rayShadows, dispose } = buildLandscape()
  const { detail, snow } = surface.world
  const heights = new DataTexture()
  const paint = landscape.detailedLand.colorNode!
  const { distant } = surface.world
  const initial = inputs(paint)
  expect(initial.has(distant.rockPalette.alpineRockLookup.value)).toBe(true)
  expect(initial.has(distant.detailEye)).toBe(true)
  expect(initial.has(heights)).toBe(false)
  expect(inputs(paint).has(snow.exposure.rainCeiling.value)).toBe(true)
  rayShadows.heightMap.lodElevation.value = heights
  detail.select(256, 4)
  surface.update({} as WebGPURenderer, landscape.sky, new PerspectiveCamera(), 10)
  expect(inputs(paint).has(heights)).toBe(true)
  expect(inputs(paint).has(detail.texture)).toBe(true)
  const release = vi.spyOn(detail.texture!, 'dispose')
  dispose()
  expect(release).not.toHaveBeenCalled()
  detail.select(0, 4)
  expect(release).toHaveBeenCalledOnce()
})

test('classic and PBR graphs pick up a HiRes atlas at the same logical resolution without rebuilding', () => {
  const { landscape, surface, dispose } = buildLandscape()
  const { detail } = surface.world
  const graphs = [landscape.land.colorNode!, landscape.detailedLand.colorNode!]
  const update = () => surface.update({} as WebGPURenderer, landscape.sky, new PerspectiveCamera(), 10)
  detail.select(256, 4)
  update()
  const grain = detail.texture
  for (const graph of graphs) expect(inputs(graph).has(grain)).toBe(true)
  detail.select(256, 4, true)
  update()
  expect(detail.resolution).toBe(256)
  expect(detail.texture?.image.width).toBe(hiresSide(256))
  for (const graph of graphs) {
    const textures = inputs(graph)
    expect(textures.has(grain)).toBe(false)
    expect(textures.has(detail.texture)).toBe(true)
  }
  detail.select(0, 4)
  dispose()
})

test('the sky probe refreshes at most twice per second and skips classic materials', () => {
  const { landscape, surface, dispose } = buildLandscape()
  const capture = vi.spyOn(CubeCamera.prototype, 'update').mockImplementation(() => {})
  const camera = new PerspectiveCamera()
  const renderer = {
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, xr: { enabled: false },
  } as WebGPURenderer
  const draw = (time: number) => surface.update(renderer, landscape.sky, camera, time)
  try {
    surface.configure(readGraphics({ quality: 'cinema', shader: 'classic' }))
    draw(1)
    expect(surface.parallax.value).toBe(0)
    expect(capture).not.toHaveBeenCalled()
    surface.configure(readGraphics({ quality: 'cinema' }))
    expect(surface.skyTexture).toBeUndefined()
    draw(2)
    expect(surface.skyTexture?.image[0]).toMatchObject({ width: 32, height: 32 })
    draw(2.3)
    expect(surface.parallax.value).toBe(1)
    expect(capture).toHaveBeenCalledOnce()
    draw(2.5)
    expect(capture).toHaveBeenCalledTimes(2)
    surface.configure(readGraphics({}))
    draw(4)
    expect(surface.skyTexture).toBeUndefined()
    expect(capture).toHaveBeenCalledTimes(2)
  } finally {
    capture.mockRestore()
    dispose()
  }
})

test('grass uses the shared wind and shelter grid and the same firefly habitats as the terrain', () => {
  const { landscape, surface, dispose } = buildLandscape()
  const { precipitation, atmosphere } = surface.world
  const blade = inputs(landscape.grass.positionNode!)
  expect(blade.has(atmosphere.airWind.value)).toBe(true)
  expect(blade.has(precipitation.ground.rainCeiling.value)).toBe(true)
  for (const material of [landscape.land, landscape.detailedLand, landscape.grass]) {
    expect(inputs(material.colorNode!).has(precipitation.ground.mistFloor.value)).toBe(true)
  }
  dispose()
})

test('water shares live wave vectors and follows coast data arriving after the first frame', () => {
  const { landscape, surface, dispose } = buildLandscape()
  const { distant, water: { uniforms } } = surface.world
  const position = landscape.water.positionNode!
  const mask = landscape.water.maskNode!
  const initial = inputs(position)
  for (const key of ['seaDirection', 'seaPhase', 'seaWindOffset', 'offshoreWindOffset', 'seaFrameOffset']) {
    expect(initial.has(uniforms[key].value), key).toBe(true)
  }
  const placeholder = surface.coast.value
  const coast = new DataTexture()
  const camera = new PerspectiveCamera()
  const update = () => surface.update({} as WebGPURenderer, landscape.sky, camera, 10)
  uniforms.islandOrigin.value = distant.projection.islandOrigin.value
  uniforms.islandSize.value = distant.projection.islandSize.value
  uniforms.coastUvScale.value = distant.coastUvScale.value
  uniforms.coastDepth.value = coast
  update()
  for (const graph of [position, mask]) {
    const current = inputs(graph)
    for (const key of ['islandOrigin', 'islandSize', 'coastUvScale', 'coastDepth']) {
      expect(current.has(uniforms[key].value), key).toBe(true)
    }
    expect(current.has(placeholder)).toBe(false)
  }
  uniforms.coastDepth.value = null
  update()
  expect(inputs(position).has(placeholder)).toBe(true)
  dispose()
  coast.dispose()
})
