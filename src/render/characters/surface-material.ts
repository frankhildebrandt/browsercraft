import { cavityPaintGlsl } from 'slop3.js/webgl/cavity-paint'
import { detailTextures } from 'slop3.js/three/detail-textures'
import { Color, MeshStandardMaterial, Vector2 } from 'three'
import { withHairSheen } from './hair-sheen'
import { finishes, type Finish } from './surface-detail'

// How strongly creases are painted and the warm shadow color they are painted with.
const paint: Record<Finish, readonly [strength: number, crease: number]> = {
  skin: [7, 0xa86a5e], hair: [3, 0x6e5a55], matte: [2.6, 0x8c8380], cloth: [2.8, 0x8a7f7a],
  leather: [2.8, 0x7d6a60], wood: [2.2, 0x7d6a60], metal: [2.2, 0x6f7280],
}

/**
 * Shared vertex-colored material for one surface family: baked detail maps, painted crease shading
 * from the per-vertex cavity, and for hair a stylized strand highlight.
 */
export function surfaceMaterial(finish: Finish) {
  const tile = finishes[finish]()
  const { normalScale, roughness, metalness } = tile
  const { map, normalMap } = detailTextures(tile)
  const material = new MeshStandardMaterial({ vertexColors: true, roughness, metalness, map, normalMap,
    normalScale: new Vector2(normalScale, normalScale) })
  material.name = `Figur ${finish}`
  const [strength, crease] = paint[finish]
  material.onBeforeCompile = shader => {
    shader.uniforms.paintStrength = { value: strength }
    shader.uniforms.paintCrease = { value: new Color(crease) }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float paintCavity;\nvarying float vPaintCavity;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaintCavity = paintCavity;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${cavityPaintGlsl}
        varying float vPaintCavity;
        uniform float paintStrength;
        uniform vec3 paintCrease;`)
      .replace('#include <lights_physical_fragment>', `
        float paintUp = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        diffuseColor.rgb *= s3CavityPaint(vPaintCavity, paintStrength, paintCrease, paintUp);
        #include <lights_physical_fragment>`)
    if (finish === 'hair') shader.fragmentShader = withHairSheen(shader.fragmentShader)
  }
  material.customProgramCacheKey = () => `figure-${finish}`
  return material
}
