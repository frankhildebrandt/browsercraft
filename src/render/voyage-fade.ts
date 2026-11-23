import type { Material } from 'three'

/** Fade the island silhouette into the marine haze without changing depth sorting. */
export function fadeVoyageLand(material: Material, visibility: { value: number }) {
  const compile = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.uniforms.voyageVisibility = visibility
    shader.fragmentShader = 'uniform float voyageVisibility;\n' + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
      #include <clipping_planes_fragment>
      if (voyageVisibility < 1.0) {
        float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
        if (grain >= voyageVisibility) discard;
      }
    `)
  }
}
