import { Mesh, MeshStandardMaterial, Texture } from 'three'
import { MeshStandardNodeMaterial } from 'three/webgpu'
import { expect, test, vi } from 'vitest'
import { disposeHeroFigure, heroFigure, heroViewHand } from '../src/render/characters/hero-figure'
import { heroMaterial, PaintedHeroMaterial } from '../src/render/characters/hero-material'
import { WebGpuHeroes } from '../src/render/webgpu/hero-material'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

function inputs(material: MeshStandardNodeMaterial) {
  const values = new Set<unknown>()
  material.colorNode!.traverse(node => {
    if ('value' in node) values.add(node.value)
  })
  return values
}

test.each([
  [0, 0, 'Modellierter Kopf'], [2, 1, 'Heldenfigur'], [5, 0, 'Heldenfigur'],
] as const)('folk %i uses the same regional colours, ink and iris as WebGL', async (folk, presentation, part) => {
  const appearance = unequippedHero(folk, presentation)
  Object.assign(appearance.features, { markings: 7, paint: 11, beard: 1, iris: 3 })
  const figure = await heroFigure(appearance)
  const source = (figure.getObjectByName(part) as Mesh).material as PaintedHeroMaterial
  expect(source).toBeInstanceOf(PaintedHeroMaterial)
  const uniforms: Record<string, { value: unknown }> = {}
  type Compile = Parameters<MeshStandardMaterial['onBeforeCompile']>
  source.onBeforeCompile({ uniforms, vertexShader: '', fragmentShader: '' } as Compile[0], {} as Compile[1])
  const cache = new WebGpuHeroes()
  const material = cache.material(source) as MeshStandardNodeMaterial
  expect(material).toBeInstanceOf(MeshStandardNodeMaterial)
  expect(material.normalMap).toBe(source.normalMap)
  expect(material.roughness).toBe(source.roughness)
  const values = inputs(material)
  for (const field of ['regionMap', 'marking', 'ink', 'iris', 'browTint', 'hornTint']) {
    expect(values.has(uniforms[field].value), field).toBe(true)
  }
  for (const tint of source.paint.tints) expect(values.has(tint)).toBe(true)
  if ('selected' in source.paint) {
    for (const color of source.paint.selected) expect(values.has(color)).toBe(true)
  } else expect(values.has(uniforms.stubble.value)).toBe(true)
  expect(cache.material(source)).toBe(material)
  const dispose = vi.spyOn(material, 'dispose')
  disposeHeroFigure(figure)
  cache.dispose()
  expect(dispose).toHaveBeenCalledOnce()
})

test('engine changes release derived hand materials and preserve the source maps for reuse', async () => {
  const cache = new WebGpuHeroes()
  const plain = new MeshStandardMaterial()
  expect(cache.material(plain)).toBe(plain)
  const hand = await heroViewHand(unequippedHero(0), 1, 'grip')
  const material = cache.material(hand.material)
  const release = vi.spyOn(material, 'dispose')
  const texture = vi.spyOn(hand.material.map!, 'dispose')
  cache.dispose()
  expect(cache.material(hand.material)).not.toBe(material)
  disposeHeroFigure(hand)
  cache.dispose()
  expect(release).toHaveBeenCalledOnce()
  expect(texture).not.toHaveBeenCalled()
})

test('two figures with the same atlas keep their individual tunic and trouser colours', () => {
  const maps = { shade: new Texture(), regions: new Texture(), detail: new Texture() }
  const look = unequippedHero(0)
  const first = heroMaterial(maps, look)
  look.baseClothing = { shirt: 3, trousers: 5 }
  const second = heroMaterial(maps, look)
  const cache = new WebGpuHeroes()
  const a = inputs(cache.material(first) as MeshStandardNodeMaterial)
  const b = inputs(cache.material(second) as MeshStandardNodeMaterial)
  expect(a.has(maps.regions) && b.has(maps.regions)).toBe(true)
  expect(a.has(second.paint.tints[2])).toBe(false)
  expect(b.has(first.paint.tints[3])).toBe(false)
  expect(first.paint.tints[2]).not.toEqual(second.paint.tints[2])
  cache.dispose()
})
