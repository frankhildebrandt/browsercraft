import { MeshStandardNodeMaterial } from 'three/webgpu'
import type { Color, Material, Node, TextureNode } from 'three/webgpu'
import { mix, texture, uniform, uv, vec3, vec4, wgslFn } from 'three/tsl'
import { recolorWgsl } from 'slop3.js/webgpu/color-remap'
import { PaintedHeroMaterial } from '../characters/hero-material'
import { paintFace } from './hero-face'

/** Preserve the painted lightness when shifting fur, hair, shirt and trousers away from the original swatches. */
const recolor = wgslFn<Node[]>(recolorWgsl)

function tint(weights: Node<'vec4'>, [a, b, c, d]: Color[]) {
  return uniform(a).mul(weights.r).add(uniform(b).mul(weights.g)).add(uniform(c).mul(weights.b)).add(uniform(d).mul(weights.a))
}

/** Both masks store inverted alpha. In a sculpted head the fourth channel represents stubble. */
function paintedColor(shade: TextureNode, mask: TextureNode, paint: PaintedHeroMaterial['paint']) {
  const weights = vec4(mask.rgb, mask.a.oneMinus())
  if ('selected' in paint) {
    const gain = tint(weights, paint.tints).add(weights.dot(vec4(1)).oneMinus().max(0))
    return vec3(recolor(shade.rgb, gain, tint(weights, paint.selected)))
  }
  const base = tint(vec4(weights.rgb, 0), paint.tints).add(weights.rgb.dot(vec3(1)).oneMinus().max(0))
  const chin = uniform(paint.tints[3]).mul(.55)
  return mix(base, chin, weights.a.mul(2).mul(uniform(paint.stubble))).mul(shade.rgb).mul(2)
}

/** Cache only the derived node materials. The figure loader owns the shared textures across engine changes. */
export class WebGpuHeroes {
  private readonly materials = new Map<Material, MeshStandardNodeMaterial>()

  material(source: Material) {
    if (!(source instanceof PaintedHeroMaterial) || !source.map) return source
    const cached = this.materials.get(source)
    if (cached) return cached
    const { normalMap, normalScale, roughness, paint, face } = source
    const material = new MeshStandardNodeMaterial({ normalMap, normalScale, roughness })
    const coords = uv()
    const shade = texture(source.map, coords), mask = texture(paint.regions, coords)
    const color = paintedColor(shade, mask, paint)
    material.colorNode = face ? paintFace(color, shade, mask, face) : color
    this.materials.set(source, material)
    source.addEventListener('dispose', this.release)
    return material
  }

  private readonly release = ({ target }: { target: Material }) => {
    target.removeEventListener('dispose', this.release)
    this.materials.get(target)?.dispose()
    this.materials.delete(target)
  }

  dispose() {
    for (const target of this.materials.keys()) this.release({ target })
  }
}
