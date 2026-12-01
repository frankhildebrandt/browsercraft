import { MeshStandardMaterial, Vector4 } from 'three'
import type { BufferGeometry, Material } from 'three'

/** Measure the fitted crown's lower edge along the centreline at brow and nape. */
function crownRim(shell: BufferGeometry, centre: number, depth: number, width: number, jointY: number) {
  const positions = shell.getAttribute('position')
  const rim = new Vector4(centre - depth * .5, Infinity, centre + depth * .5, Infinity)
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i), y = positions.getY(i) + jointY
    if (Math.abs(positions.getX(i)) > width * .16) continue
    if (z < centre - depth * .28 && y < rim.y) rim.y = y
    if (z > centre + depth * .28 && y < rim.w) rim.w = y
  }
  return rim
}

/** Clip the painted mane at its morphed height where the worn crown covers it, keeping the neck fringe. */
export function tuckHelmetMane(material: Material | Material[], shell: BufferGeometry,
  centre: number, depth: number, width: number, jointY: number) {
  if (!(material instanceof MeshStandardMaterial)) return
  const rim = crownRim(shell, centre, depth, width, jointY)
  if (!Number.isFinite(rim.y) || !Number.isFinite(rim.w)) return
  const compile = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-covered-mane'
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    shader.uniforms.crownRim = { value: rim }
    shader.vertexShader = 'varying vec3 manePoint;\n' + shader.vertexShader.replace('#include <morphtarget_vertex>',
      '#include <morphtarget_vertex>\nmanePoint = transformed;')
    shader.fragmentShader = 'uniform vec4 crownRim;\nvarying vec3 manePoint;\n' + shader.fragmentShader
      .replace('#include <alphatest_fragment>', `
        #include <alphatest_fragment>
        float alongCrown = clamp((manePoint.z - crownRim.x) / (crownRim.z - crownRim.x), 0.0, 1.0);
        float hem = mix(crownRim.y, crownRim.w, alongCrown) + .008;
        if (weights.g > .25 && manePoint.y > hem && abs(facePoint.x) < .16) discard;
      `)
  }
}
