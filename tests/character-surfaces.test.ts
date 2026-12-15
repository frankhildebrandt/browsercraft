import { cavityPaintGlsl } from 'slop3.js/webgl/cavity-paint'
import { recolorGlsl } from 'slop3.js/webgl/color-remap'
import { markingsGlsl } from 'slop3.js/webgl/face-markings'
import { strandSheenGlsl } from 'slop3.js/webgl/strand-sheen'
import { ShaderLib, Texture, type MeshStandardMaterial, type WebGLRenderer } from 'three'
import { expect, test } from 'vitest'
import { defaultAppearance } from '../src/characters/appearance'
import { addFacePaint } from '../src/render/characters/hero-face-paint'
import { heroMaterial } from '../src/render/characters/hero-material'
import { PixelMesh } from '../src/render/characters/pixel-mesh'
import { surfaceMaterial } from '../src/render/characters/surface-material'

function program(material: MeshStandardMaterial) {
  const shader = { ...ShaderLib.standard, uniforms: { ...ShaderLib.standard.uniforms } }
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer)
  return shader
}

test('only the smooth mirrored fold carries paint between ordinary boxes and pixels', () => {
  const builder = new PixelMesh()
  builder.box(0, 0, 0, 1, 1, 1, 0xffffff)
  builder.sculpt({
    points: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    triangles: [0, 1, 2, 0, 0, 3, 1, 1],
  }, [0, 0, 0], [-1, 1, 1], [0xff0000, 0x0000ff], 'matte', true, true)
  builder.pixel(0, 0, 0, 1, 1, 0xffffff)
  builder.box(0, 0, 0, 1, 1, 1, 0xffffff, 'metal')
  const { geometry } = builder.mesh()
  try {
    const { paintCavity, color, position } = geometry.attributes
    expect(geometry.groups.map(group => group.count)).toEqual([48, 36])
    expect(paintCavity.count).toBe(position.count)
    const values = Array.from(paintCavity.array)
    expect(values.slice(0, 36).every(v => v === 0)).toBe(true)
    expect(values[36]).toBeGreaterThan(0)
    expect(values.slice(42).every(v => v === 0)).toBe(true)
    expect([color.getX(36), color.getY(36), color.getZ(36)]).toEqual([.5, 0, .5])
    expect(position.getX(38)).toBe(-1)
  } finally {
    geometry.dispose()
  }
})

test.each(['hair', 'cloth'] as const)('the %s finish keeps its own light response and shared paint channel', finish => {
  const material = surfaceMaterial(finish)
  try {
    const { fragmentShader, vertexShader } = program(material)
    expect(fragmentShader.split(cavityPaintGlsl)).toHaveLength(2)
    expect(vertexShader).toContain('vPaintCavity = paintCavity')
    expect(fragmentShader.includes(strandSheenGlsl)).toBe(finish === 'hair')
    expect(material.map!.repeat.x).toBe(finish === 'hair' ? 9 : 14)
    expect(material.normalMap!.repeat.equals(material.map!.repeat)).toBe(true)
  } finally {
    material.map!.dispose()
    material.normalMap!.dispose()
    material.dispose()
  }
})

test('the one-sided marking keeps the signed rest coordinate after hero recoloring', () => {
  const appearance = defaultAppearance()
  appearance.features.markings = 2
  const texture = new Texture()
  const material = heroMaterial({ shade: texture, regions: texture, detail: texture }, appearance)
  try {
    addFacePaint(material, appearance, 'human')
    const shader = program(material)
    expect(shader.uniforms.marking.value).toBe(2)
    expect(shader.vertexShader).toContain('facePoint = position')
    expect(shader.fragmentShader.split(recolorGlsl)).toHaveLength(2)
    expect(shader.fragmentShader.split(markingsGlsl)).toHaveLength(2)
    expect(shader.fragmentShader).toContain('s3FoldedMarking(p, facePoint.x, marking)')
  } finally {
    texture.dispose()
    material.dispose()
  }
})
