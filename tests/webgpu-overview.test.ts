import { BufferGeometry, CanvasTexture, DataTexture, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'
import { MeshBasicNodeMaterial, type Node } from 'three/webgpu'
import { expect, test, vi } from 'vitest'
import { AlpineRockPalette } from '../src/render/alpine-rock-palette'
import { hiresPixels } from '../src/render/materials/hires-pixels'
import { BlockSurfaceDetail } from '../src/render/block-surface-detail'
import { DetailRange } from '../src/render/detail-range'
import { DistantTerrain } from '../src/render/distant-terrain'
import { makeAtmosphere } from '../src/render/environment'
import { GroundMist } from '../src/render/ground-mist'
import { GroundSnow } from '../src/render/ground-snow'
import { Precipitation } from '../src/render/precipitation'
import { TerrainFog } from '../src/render/terrain-fog'
import { UnderwaterView } from '../src/render/underwater'
import { WebGpuOverview } from '../src/render/webgpu/overview'
import { WebGpuSurface } from '../src/render/webgpu/surface'
import { VoyageFade } from '../src/render/voyage-fade'
import { ATLAS_TILES } from '../src/world/atlas-layout'

function fixture() {
  const atmosphere = makeAtmosphere()
  const precipitation = new Precipitation()
  const { ground } = precipitation
  const snow = new GroundSnow(ground)
  const underwater = new UnderwaterView()
  const fog = new TerrainFog(atmosphere, underwater, new GroundMist(ground, atmosphere.mistColor))
  const rock = new AlpineRockPalette(new Uint8Array(ATLAS_TILES ** 2 * 3))
  const atlas = new CanvasTexture()
  const detail = new DetailRange()
  const distant = new DistantTerrain(rock, atlas, new VoyageFade(), detail, snow, fog)
  const columns = new DataTexture(), water = new DataTexture()
  const overview = new WebGpuOverview(columns, water, distant, atlas, new MeshBasicNodeMaterial())
  return { atmosphere, snow, underwater, precipitation, detail, atlas, distant, columns, water, overview }
}

function inputs(root: Node) {
  const values = new Set<unknown>()
  root.traverse(node => {
    if ('value' in node) values.add(node.value)
    if ('getAttributeName' in node && typeof node.getAttributeName === 'function') values.add(node.getAttributeName())
  })
  return values
}

test('the main camera drives the same resident section cutoffs on land, structures, trees and ocean', () => {
  const { detail, distant, columns, water, overview } = fixture()
  detail.update([-71, 140, 820], 96, true)
  for (const material of [overview.terrain, overview.construction, overview.trees, overview.sea]) {
    const values = inputs(material.maskNode!)
    expect(values.has(distant.detailEye)).toBe(true)
    expect(values.has(material === overview.sea ? water : columns)).toBe(true)
  }
  detail.update([-23, 10, -42], 64, true)
  expect(distant.detailEye.toArray()).toEqual([-23, 10, -42])
  expect(inputs(overview.terrain.positionNode!).has(distant.detailEye)).toBe(true)
  expect(inputs(overview.transition.maskNode!).has('transitionColumn')).toBe(true)
  overview.dispose()
})

test('changing the LOD switches the atlas in the existing construction shader without changing the transition material', () => {
  const { overview, atlas, distant } = fixture()
  const geometry = new BufferGeometry().setAttribute('constructionTile', new Float32BufferAttribute([1], 1))
  const construction = overview.material(geometry)
  expect(construction).toBe(overview.construction)
  const materialInputs = inputs(construction.colorNode!)
  for (const input of [atlas, distant.rockPalette.alpineRockLookup.value, 'constructionTile', 'constructionShade']) {
    expect(materialInputs.has(input)).toBe(true)
  }
  for (const lod of ['standard', 'high', 'cinematic', 'low'] as const) {
    distant.setQuality(lod)
    const flags: unknown[] = []
    construction.colorNode!.traverse(node => {
      if (!('isUniformNode' in node) || !('value' in node) || typeof node.value !== 'number') return
      flags.push(node.value)
    })
    expect(flags.includes(1)).toBe(lod === 'high' || lod === 'cinematic')
  }
  geometry.setAttribute('transitionColumn', new Float32BufferAttribute([0], 1))
  expect(overview.material(geometry)).toBe(overview.transition)
  expect(inputs(overview.transition.colorNode!).has('textureWeight')).toBe(true)
  expect(materialInputs.has('textureWeight')).toBe(false)
  const release = vi.spyOn(atlas, 'dispose')
  overview.dispose()
  expect(release).not.toHaveBeenCalled()
  geometry.dispose()
})

test('only the surveyed terrain reads snow retention while trees keep their per-instance colours', () => {
  const { atmosphere, snow, underwater, precipitation, distant, overview } = fixture()
  const surface = new WebGpuSurface({ atmosphere, snow, underwater, precipitation, distant, sky: new Mesh(), water: new ShaderMaterial(),
    wetness: { value: 0 }, rift: { value: 0 }, detail: new BlockSurfaceDetail({ bake: hiresPixels }) })
  surface.applyOverview(overview)
  for (const material of overview.materials) {
    expect(inputs(material.colorNode!).has('snowRetention')).toBe(material === overview.terrain)
  }
  expect(overview.trees.vertexColors).toBe(true)
  expect(overview.construction.vertexColors).toBe(false)
  overview.dispose()
  surface.dispose()
})
